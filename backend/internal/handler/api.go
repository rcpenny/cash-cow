package handler

import (
	"encoding/json"
	"net/http"
	"sync"
	"time"

	"cashcow-backend/internal/domain/summary"
	"cashcow-backend/internal/middleware"
	"cashcow-backend/internal/model"
	"cashcow-backend/internal/store"
)

const MaxActiveHoldings = 20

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

// GET /api/v1/companies — 返回严选现金牛名录与最新汇率（对应 companies + fx_rates）
func (a *API) ListCompanies(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{
		"companies": model.DefaultCompanies(),
		"fxRates":   model.DefaultFXRates(),
	})
}

// GET /api/v1/bootstrap — 返回当前用户基础信息与持仓（对应 users + user_holdings）
func (a *API) Bootstrap(w http.ResponseWriter, r *http.Request) {
	openID := middleware.OpenIDFromContext(r.Context())
	st, err := a.store.GetOrInit(openID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, st)
}

// GET /api/v1/holdings/summary — 返回单公司原币穿透与集团 CNY 汇总指标
func (a *API) GetHoldingsSummary(w http.ResponseWriter, r *http.Request) {
	openID := middleware.OpenIDFromContext(r.Context())
	st, err := a.store.GetOrInit(openID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}

	startedDate, holdingDays := computeGroupDays(st.CreatedAt)
	resp, err := summary.Calculate(
		st.Holdings,
		model.DefaultCompanies(),
		model.DefaultFXRates(),
		startedDate,
		holdingDays,
	)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, resp)
}

func computeGroupDays(createdAt string) (string, int) {
	t, err := time.Parse(time.RFC3339, createdAt)
	if err != nil {
		now := time.Now()
		return now.Format("2006-01-02"), 1
	}
	days := int(time.Since(t).Hours()/24) + 1
	if days < 1 {
		days = 1
	}
	return t.Format("2006-01-02"), days
}

// PUT /api/v1/state — 全量同步用户持仓
func (a *API) SyncState(w http.ResponseWriter, r *http.Request) {
	a.mu.Lock()
	defer a.mu.Unlock()

	openID := middleware.OpenIDFromContext(r.Context())
	var req struct {
		Holdings map[string]uint64 `json:"holdings"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid JSON body"})
		return
	}

	cleaned := make(map[string]uint64)
	for companyID, shares := range req.Holdings {
		if shares == 0 {
			continue
		}
		if !model.ValidCompanyIDs[companyID] {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "unknown companyId: " + companyID})
			return
		}
		cleaned[companyID] = shares
	}
	if len(cleaned) > MaxActiveHoldings {
		writeJSON(w, http.StatusConflict, map[string]string{"error": "持仓数量不能超过 20 家公司"})
		return
	}

	st, err := a.store.GetOrInit(openID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	st.Holdings = cleaned
	if err := a.store.Save(openID, st); err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, st)
}

// POST /api/v1/holdings — 新增或更新一条持仓（shares > 0）
func (a *API) AddHolding(w http.ResponseWriter, r *http.Request) {
	a.mu.Lock()
	defer a.mu.Unlock()

	openID := middleware.OpenIDFromContext(r.Context())
	var req struct {
		CompanyID string `json:"companyId"`
		Shares    uint64 `json:"shares"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.CompanyID == "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "missing companyId"})
		return
	}
	if !model.ValidCompanyIDs[req.CompanyID] {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "unknown companyId"})
		return
	}
	if req.Shares == 0 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "持股数必须大于 0"})
		return
	}

	st, err := a.store.GetOrInit(openID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}

	if _, exists := st.Holdings[req.CompanyID]; !exists && len(st.Holdings) >= MaxActiveHoldings {
		writeJSON(w, http.StatusConflict, map[string]string{"error": "持仓已达 20 家公司上限"})
		return
	}

	st.Holdings[req.CompanyID] = req.Shares
	if err := a.store.Save(openID, st); err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, st)
}

// PATCH /api/v1/holdings/{companyId}/shares — 更新持股数（shares > 0）
func (a *API) UpdateShares(w http.ResponseWriter, r *http.Request) {
	a.mu.Lock()
	defer a.mu.Unlock()

	openID := middleware.OpenIDFromContext(r.Context())
	companyID := r.PathValue("companyId")
	if !model.ValidCompanyIDs[companyID] {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "unknown companyId"})
		return
	}

	var req struct {
		Shares uint64 `json:"shares"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.Shares == 0 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "持股数必须大于 0"})
		return
	}

	st, err := a.store.GetOrInit(openID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	if _, exists := st.Holdings[companyID]; !exists && len(st.Holdings) >= MaxActiveHoldings {
		writeJSON(w, http.StatusConflict, map[string]string{"error": "持仓已达 20 家公司上限"})
		return
	}

	st.Holdings[companyID] = req.Shares
	if err := a.store.Save(openID, st); err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, st)
}

// DELETE /api/v1/holdings/{companyId} — 移出持仓
func (a *API) RemoveHolding(w http.ResponseWriter, r *http.Request) {
	a.mu.Lock()
	defer a.mu.Unlock()

	openID := middleware.OpenIDFromContext(r.Context())
	companyID := r.PathValue("companyId")
	if !model.ValidCompanyIDs[companyID] {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "unknown companyId"})
		return
	}

	st, err := a.store.GetOrInit(openID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}

	delete(st.Holdings, companyID)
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

// POST /api/v1/dev/onboarding-empty — 重置为 0 持仓空白状态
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
