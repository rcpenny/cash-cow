package handler

import (
	"encoding/json"
	"errors"
	"net/http"
	"strings"
	"sync"
	"time"
	"unicode/utf8"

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

// POST /api/v1/feedbacks — 提交用户反馈或公司许愿（每人每个自然日最多 1 条）
func (a *API) CreateFeedback(w http.ResponseWriter, r *http.Request) {
	a.mu.Lock()
	defer a.mu.Unlock()

	openID := middleware.OpenIDFromContext(r.Context())
	var req struct {
		Category string `json:"category"`
		Content  string `json:"content"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid JSON body"})
		return
	}

	category := strings.TrimSpace(req.Category)
	if !model.ValidFeedbackCategories[category] {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "反馈类型不合法"})
		return
	}

	content := strings.TrimSpace(req.Content)
	contentLen := utf8.RuneCountInString(content)
	if contentLen == 0 || contentLen > 500 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "内容长度须在 1~500 字之间"})
		return
	}

	st, err := a.store.GetOrInit(openID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}

	now := time.Now()
	fb, err := a.store.CreateFeedback(openID, &model.UserFeedback{
		UserID:       st.UserID,
		FeedbackDate: now.Format("2006-01-02"),
		Category:     category,
		Content:      content,
		Status:       model.FeedbackStatusPending,
		CreatedAt:    now.Format(time.RFC3339),
	})
	if err != nil {
		if errors.Is(err, store.ErrDailyFeedbackLimit) {
			writeJSON(w, http.StatusTooManyRequests, map[string]string{"error": "今天已经提交过啦，明天再来许愿吧~"})
			return
		}
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}

	writeJSON(w, http.StatusCreated, fb)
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
