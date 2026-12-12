package handler

import (
	"encoding/json"
	"net/http"
	"time"

	"cashcow-backend/internal/middleware"
	"cashcow-backend/internal/model"
	"cashcow-backend/internal/store"
)

const (
	MaxActiveSlots = 20
	FreePunchSlots = 4
	PackPunchSize  = 4
)

type API struct {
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

// PUT /api/v1/state — 同步个人完整集团状态（前端状态变更自动落盘到 Go 后端）
func (a *API) SyncState(w http.ResponseWriter, r *http.Request) {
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

// POST /api/v1/holdings/add — 服务端强校验 20 槽上限与不可逆打孔卡规则
func (a *API) AddCompany(w http.ResponseWriter, r *http.Request) {
	openID := middleware.OpenIDFromContext(r.Context())
	var req struct {
		CompanyID string `json:"companyId"`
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
		writeJSON(w, http.StatusConflict, map[string]string{"error": "max 20 active slots reached"})
		return
	}

	totalCap := FreePunchSlots + st.PurchasedBatches*PackPunchSize
	if len(st.PunchHistory) >= totalCap {
		writeJSON(w, http.StatusPaymentRequired, map[string]string{"error": "no remaining punches"})
		return
	}

	st.Order = append(st.Order, req.CompanyID)
	if st.Holdings[req.CompanyID] <= 0 {
		st.Holdings[req.CompanyID] = meta.DemoAddShares
	}
	st.PunchHistory = append(st.PunchHistory, model.PunchRecord{
		CompanyID: meta.ID,
		Code:      meta.Code,
		Name:      meta.Name,
		Date:      time.Now().Format("2006-01-02"),
		Active:    true,
	})

	if err := a.store.Save(openID, st); err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, st)
}

// POST /api/v1/punch-card/buy-pack — 模拟 ¥20 一次性买断 +4 卡槽
func (a *API) BuyPunchPack(w http.ResponseWriter, r *http.Request) {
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

// POST /api/v1/dev/reset — 重置本地演示数据
func (a *API) ResetDemo(w http.ResponseWriter, r *http.Request) {
	openID := middleware.OpenIDFromContext(r.Context())
	st, err := a.store.Reset(openID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, st)
}
