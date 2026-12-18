package handler

import (
	"encoding/json"
	"net/http"
	"strings"
	"sync"
	"time"

	"cashcow-backend/internal/middleware"
	"cashcow-backend/internal/model"
	"cashcow-backend/internal/store"
)

const (
	MaxActiveSlots  = 20
	FreePunchSlots  = 4
	PackPunchSize   = 4
	MinPunchShares  = 100
	UndoGracePeriod = 10 * time.Minute
)

type API struct {
	mu    sync.Mutex
	store store.Store
}

func NewAPI(st store.Store) *API {
	return &API{store: st}
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func (a *API) Health(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{
		"status":  "ok",
		"service": "cashcow-go-backend",
		"mode":    "local-json-sim",
		"time":    time.Now().Format(time.RFC3339),
	})
}

// GET /api/v1/bootstrap
func (a *API) Bootstrap(w http.ResponseWriter, r *http.Request) {
	openID := middleware.OpenIDFromContext(r.Context())
	st, err := a.store.GetOrInit(openID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, st)
}

// PUT /api/v1/state — 同步个人完整集团状态（保留服务端打孔卡真相，不覆盖买断批次数与历史）
func (a *API) SyncState(w http.ResponseWriter, r *http.Request) {
	a.mu.Lock()
	defer a.mu.Unlock()

	openID := middleware.OpenIDFromContext(r.Context())
	var incoming model.UserGroupState
	if err := json.NewDecoder(r.Body).Decode(&incoming); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid JSON body"})
		return
	}
	if err := a.store.Save(openID, &incoming); err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, incoming)
}

// POST /api/v1/holdings/punch（及兼容别名 /api/v1/holdings/add）
// 服务端强校验 20 槽上限与不可逆打孔卡规则，记录打孔时间戳与买入理由时间胶囊
func (a *API) PunchCompany(w http.ResponseWriter, r *http.Request) {
	a.mu.Lock()
	defer a.mu.Unlock()

	openID := middleware.OpenIDFromContext(r.Context())
	var req struct {
		CompanyID string `json:"companyId"`
		Shares    int64  `json:"shares"`
		Reason    string `json:"reason"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.CompanyID == "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "missing companyId"})
		return
	}
	meta, ok := model.CatalogMeta[req.CompanyID]
	if !ok {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "unknown companyId"})
		return
	}

	st, err := a.store.GetOrInit(openID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}

	for _, id := range st.Order {
		if id == req.CompanyID {
			writeJSON(w, http.StatusOK, st)
			return
		}
	}

	if len(st.Order) >= MaxActiveSlots {
		writeJSON(w, http.StatusConflict, map[string]string{"error": "展柜已达 20 个槽位上限，请先移出一家旧公司。"})
		return
	}

	totalCap := FreePunchSlots + st.PurchasedBatches*PackPunchSize
	if len(st.PunchHistory) >= totalCap {
		writeJSON(w, http.StatusPaymentRequired, map[string]string{"error": "当前打孔机会已用完，请购买卡槽包后再打孔。"})
		return
	}

	shares := req.Shares
	if shares == 0 {
		if st.Holdings[req.CompanyID] >= MinPunchShares {
			shares = st.Holdings[req.CompanyID]
		} else {
			shares = meta.DemoAddShares
		}
	}
	if shares < MinPunchShares {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "持股数至少为 100 股（1 手起）"})
		return
	}

	now := time.Now()
	st.Order = append(st.Order, req.CompanyID)
	st.Holdings[req.CompanyID] = shares
	st.PunchHistory = append(st.PunchHistory, model.PunchRecord{
		CompanyID: meta.ID,
		Code:      meta.Code,
		Name:      meta.Name,
		Date:      now.Format("2006-01-02"),
		PunchedAt: now.Format(time.RFC3339),
		Reason:    strings.TrimSpace(req.Reason),
		Active:    true,
	})

	if err := a.store.Save(openID, st); err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, st)
}

// DELETE /api/v1/holdings/{companyId}?undo=true
// 常规移出：不返还打孔次数，将最新活跃打孔标记为 active=false；
// 若 ?undo=true 且距离打孔在 10 分钟宽限期内：撤销手滑录入并退还该孔。
func (a *API) RemoveCompany(w http.ResponseWriter, r *http.Request) {
	a.mu.Lock()
	defer a.mu.Unlock()

	openID := middleware.OpenIDFromContext(r.Context())
	companyID := r.PathValue("companyId")
	if companyID == "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "missing companyId"})
		return
	}
	if _, ok := model.CatalogMeta[companyID]; !ok {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "unknown companyId"})
		return
	}

	st, err := a.store.GetOrInit(openID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}

	wantUndo := r.URL.Query().Get("undo") == "true"

	// 找到该公司的最新一条活跃打孔记录
	punchIdx := -1
	for i := len(st.PunchHistory) - 1; i >= 0; i-- {
		if st.PunchHistory[i].CompanyID == companyID && st.PunchHistory[i].Active {
			punchIdx = i
			break
		}
	}

	if wantUndo {
		if punchIdx == -1 {
			writeJSON(w, http.StatusConflict, map[string]string{"error": "未找到可撤销的活跃打孔记录"})
			return
		}
		punchedAtStr := st.PunchHistory[punchIdx].PunchedAt
		punchedAt, parseErr := time.Parse(time.RFC3339, punchedAtStr)
		if parseErr != nil || time.Since(punchedAt) > UndoGracePeriod {
			writeJSON(w, http.StatusConflict, map[string]string{"error": "已超过 10 分钟手滑撤销宽限期，该孔已正式落印定格。"})
			return
		}
		// 撤销该孔：从 PunchHistory 移除，退还打孔次数
		st.PunchHistory = append(st.PunchHistory[:punchIdx], st.PunchHistory[punchIdx+1:]...)
	} else if punchIdx != -1 {
		// 正式移出：永久留下“已移出”印记，不返还打孔次数
		st.PunchHistory[punchIdx].Active = false
	}

	nextOrder := make([]string, 0, len(st.Order))
	for _, id := range st.Order {
		if id != companyID {
			nextOrder = append(nextOrder, id)
		}
	}
	st.Order = nextOrder
	st.Holdings[companyID] = 0
	delete(st.AwayMap, companyID)

	if err := a.store.Save(openID, st); err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, st)
}

// PATCH /api/v1/holdings/{companyId}/shares — 仅更新股数，绝不触碰打孔记录
func (a *API) UpdateShares(w http.ResponseWriter, r *http.Request) {
	a.mu.Lock()
	defer a.mu.Unlock()

	openID := middleware.OpenIDFromContext(r.Context())
	companyID := r.PathValue("companyId")
	if _, ok := model.CatalogMeta[companyID]; !ok {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "unknown companyId"})
		return
	}

	var req struct {
		Shares int64 `json:"shares"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.Shares < MinPunchShares {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "持股数至少为 100 股（1 手起）"})
		return
	}

	st, err := a.store.GetOrInit(openID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}

	st.Holdings[companyID] = req.Shares
	if err := a.store.Save(openID, st); err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, st)
}

// POST /api/v1/punch-card/buy-pack — 模拟 ¥20 一次性买断 +4 卡槽
func (a *API) BuyPunchPack(w http.ResponseWriter, r *http.Request) {
	a.mu.Lock()
	defer a.mu.Unlock()

	openID := middleware.OpenIDFromContext(r.Context())
	st, err := a.store.GetOrInit(openID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	st.PurchasedBatches++
	if err := a.store.Save(openID, st); err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, st)
}

// POST /api/v1/dev/reset — 重置本地演示数据（回到 4 家示范公司）
func (a *API) ResetDemo(w http.ResponseWriter, r *http.Request) {
	a.mu.Lock()
	defer a.mu.Unlock()

	openID := middleware.OpenIDFromContext(r.Context())
	st, err := a.store.Reset(openID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, st)
}

// POST /api/v1/dev/onboarding-empty — 重置为 0 持仓空白打孔卡，用于体验首次冷启动引导
func (a *API) ResetOnboardingEmpty(w http.ResponseWriter, r *http.Request) {
	a.mu.Lock()
	defer a.mu.Unlock()

	openID := middleware.OpenIDFromContext(r.Context())
	st := model.EmptyUserState(openID, time.Now().Format(time.RFC3339))
	if err := a.store.Save(openID, st); err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, st)
}
