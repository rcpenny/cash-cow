package handler

import (
	"encoding/json"
	"errors"
	"net/http"
	"strconv"
	"strings"
	"sync"
	"time"
	"unicode/utf8"

	"cashcow-backend/internal/domain/summary"
	"cashcow-backend/internal/middleware"
	"cashcow-backend/internal/model"
	"cashcow-backend/internal/store"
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

// GET /api/v1/companies — 返回严选现金牛名录与最新汇率，支持可选 ?q=（代码/名称/别名/行业）、?sector=、?limit=
func (a *API) ListCompanies(w http.ResponseWriter, r *http.Request) {
	query := r.URL.Query()
	q := strings.ToLower(strings.TrimSpace(query.Get("q")))

	var filterSector *uint8
	if rawSector := strings.TrimSpace(query.Get("sector")); rawSector != "" {
		v, err := strconv.ParseUint(rawSector, 10, 8)
		if err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid sector parameter"})
			return
		}
		sec := uint8(v)
		filterSector = &sec
	}

	limit := 0
	if rawLimit := strings.TrimSpace(query.Get("limit")); rawLimit != "" {
		v, err := strconv.Atoi(rawLimit)
		if err != nil || v <= 0 {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid limit parameter"})
			return
		}
		limit = v
	}

	all, err := a.store.GetCompanies()
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	fxRates, err := a.store.GetFXRates()
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	matched := make([]model.Company, 0, len(all))
	for _, c := range all {
		if filterSector != nil && uint8(c.Sector) != *filterSector {
			continue
		}
		if q != "" {
			if !strings.Contains(strings.ToLower(c.ID), q) &&
				!strings.Contains(strings.ToLower(c.Code), q) &&
				!strings.Contains(strings.ToLower(c.Name), q) &&
				!strings.Contains(strings.ToLower(c.Alias), q) &&
				!strings.Contains(strings.ToLower(c.SectorName), q) &&
				!strings.Contains(strings.ToLower(c.SubSectorName), q) {
				continue
			}
		}
		matched = append(matched, c)
	}

	total := len(matched)
	if limit > 0 && len(matched) > limit {
		matched = matched[:limit]
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"companies": matched,
		"total":     total,
		"fxRates":   fxRates,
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

	companies, err := a.store.GetCompanies()
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	fxRates, err := a.store.GetFXRates()
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}

	startedDate, holdingDays := computeGroupDays(st.CreatedAt)
	resp, err := summary.Calculate(
		st.Holdings,
		companies,
		fxRates,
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

func hasPunched(st *model.UserState, companyID string) bool {
	for _, rec := range st.PunchHistory {
		if rec.CompanyID == companyID {
			return true
		}
	}
	return false
}

// POST /api/v1/punches — 打孔（纯席位动作，永久解锁该公司，最多 20 家）
func (a *API) PunchCompany(w http.ResponseWriter, r *http.Request) {
	a.mu.Lock()
	defer a.mu.Unlock()

	openID := middleware.OpenIDFromContext(r.Context())
	var req struct {
		CompanyID string `json:"companyId"`
		Reason    string `json:"reason"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.CompanyID == "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "missing companyId"})
		return
	}
	company, ok := model.CompanyByID[req.CompanyID]
	if !ok {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "unknown companyId"})
		return
	}
	reason := strings.TrimSpace(req.Reason)
	if utf8.RuneCountInString(reason) > model.MaxBuyReasonRunes {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "买入理由不能超过 140 字"})
		return
	}

	st, err := a.store.GetOrInit(openID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	if hasPunched(st, req.CompanyID) {
		writeJSON(w, http.StatusConflict, map[string]string{"error": "该公司已在你的打孔卡席位中，无需重复打孔"})
		return
	}
	if uint32(len(st.PunchHistory)) >= model.MaxPunchSlots {
		writeJSON(w, http.StatusConflict, map[string]string{"error": "20 孔打孔卡已全部用满"})
		return
	}
	if uint32(len(st.PunchHistory)) >= st.PunchCapacity {
		writeJSON(w, http.StatusPaymentRequired, map[string]string{"error": "当前打孔额度已用完，请先扩容卡槽"})
		return
	}

	now := time.Now()
	st.PunchHistory = append(st.PunchHistory, model.PunchRecord{
		CompanyID: req.CompanyID,
		Code:      company.Code,
		Name:      company.Name,
		Date:      now.Format("2006-01-02"),
		PunchedAt: now.Format(time.RFC3339),
		Reason:    reason,
		Active:    st.Holdings[req.CompanyID] > 0,
	})
	if err := a.store.Save(openID, st); err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, st)
}

// POST /api/v1/holdings/shares — 调整已打孔公司的持股数（shares >= 0；0 表示清仓空仓保留记录，不耗孔）
func (a *API) UpdateShares(w http.ResponseWriter, r *http.Request) {
	a.mu.Lock()
	defer a.mu.Unlock()

	openID := middleware.OpenIDFromContext(r.Context())
	var req struct {
		CompanyID string  `json:"companyId"`
		Shares    *uint64 `json:"shares"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.CompanyID == "" || req.Shares == nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "missing companyId or shares"})
		return
	}
	if !model.ValidCompanyIDs[req.CompanyID] {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "unknown companyId"})
		return
	}

	st, err := a.store.GetOrInit(openID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	if !hasPunched(st, req.CompanyID) {
		writeJSON(w, http.StatusForbidden, map[string]string{"error": "请先为该公司打孔，再记录持股数"})
		return
	}

	st.Holdings[req.CompanyID] = *req.Shares
	if err := a.store.Save(openID, st); err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, st)
}

// POST /api/v1/holdings/order — 保存展柜拖拽顺序（仅允许重排当前 shares > 0 的在持公司）
func (a *API) ReorderHoldings(w http.ResponseWriter, r *http.Request) {
	a.mu.Lock()
	defer a.mu.Unlock()

	openID := middleware.OpenIDFromContext(r.Context())
	var req struct {
		Order []string `json:"order"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid JSON body"})
		return
	}

	st, err := a.store.GetOrInit(openID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}

	activeSet := make(map[string]bool)
	for id, shares := range st.Holdings {
		if shares > 0 {
			activeSet[id] = true
		}
	}
	if len(req.Order) != len(activeSet) {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "order must match active holdings"})
		return
	}
	seen := make(map[string]bool, len(req.Order))
	for _, id := range req.Order {
		if !activeSet[id] || seen[id] {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid company in order: " + id})
			return
		}
		seen[id] = true
	}

	st.Order = req.Order
	if err := a.store.Save(openID, st); err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, st)
}

// POST /api/v1/orders/punch-pack — 扩容买断（每批 +4 孔，上限 20 孔；本地演示支持 mockPay）
func (a *API) BuyPunchPack(w http.ResponseWriter, r *http.Request) {
	a.mu.Lock()
	defer a.mu.Unlock()

	openID := middleware.OpenIDFromContext(r.Context())
	var req struct {
		Batches uint32 `json:"batches"`
		MockPay bool   `json:"mockPay"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid JSON body"})
		return
	}
	if req.Batches == 0 {
		req.Batches = 1
	}
	if !req.MockPay {
		writeJSON(w, http.StatusNotImplemented, map[string]string{"error": "微信支付 v3 尚未接入，本地演示请传 mockPay: true"})
		return
	}

	st, err := a.store.GetOrInit(openID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	if st.PunchCapacity >= model.MaxPunchSlots {
		writeJSON(w, http.StatusConflict, map[string]string{"error": "打孔卡已达 20 孔上限"})
		return
	}

	nextCap := st.PunchCapacity + req.Batches*model.PackPunchSize
	if nextCap > model.MaxPunchSlots {
		nextCap = model.MaxPunchSlots
	}
	st.PunchCapacity = nextCap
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
