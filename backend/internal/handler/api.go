package handler

import (
	"crypto/subtle"
	"encoding/json"
	"errors"
	"fmt"
	"math/big"
	"net/http"
	"sort"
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

const (
	MaxEventWindowDays = 14
	MaxHoldingShares   = 10_000_000
)

type API struct {
	mu         sync.Mutex
	store      store.Store
	adminToken string
	storeMode  string
	now        func() time.Time
}

func NewAPI(st store.Store) *API {
	return &API{store: st, storeMode: "local-json", now: time.Now}
}

func (a *API) SetStoreMode(mode string) {
	if m := strings.TrimSpace(mode); m != "" {
		a.storeMode = m
	}
}

func (a *API) currentTime() time.Time {
	if a.now != nil {
		return a.now()
	}
	return time.Now()
}

func (a *API) SetAdminToken(token string) {
	a.adminToken = strings.TrimSpace(token)
}

func (a *API) checkAdminAuth(w http.ResponseWriter, r *http.Request) bool {
	if a.adminToken == "" {
		writeJSON(w, http.StatusForbidden, map[string]string{"error": "admin API disabled (ADMIN_TOKEN not configured)"})
		return false
	}
	provided := strings.TrimSpace(r.Header.Get("X-Admin-Token"))
	if subtle.ConstantTimeCompare([]byte(provided), []byte(a.adminToken)) != 1 {
		writeJSON(w, http.StatusForbidden, map[string]string{"error": "invalid admin token"})
		return false
	}
	return true
}

func maskOpenID(openID string) string {
	r := []rune(openID)
	if len(r) <= 6 {
		return openID
	}
	return string(r[:4]) + "…" + string(r[len(r)-3:])
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func (a *API) Health(w http.ResponseWriter, _ *http.Request) {
	mode := a.storeMode
	if mode == "" {
		mode = "local-json"
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status":  "ok",
		"service": "cashcow-go-backend",
		"mode":    mode,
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
	if *req.Shares > MaxHoldingShares {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "单家公司持股数不能超过 1000 万股"})
		return
	}
	if companies, err := a.store.GetCompanies(); err == nil {
		for _, comp := range companies {
			if comp.ID == req.CompanyID && comp.TotalShares > 0 && *req.Shares > comp.TotalShares {
				writeJSON(w, http.StatusBadRequest, map[string]string{"error": "持股数不能超过该公司总股本"})
				return
			}
		}
	} else if comp, ok := model.CompanyByID[req.CompanyID]; ok && comp.TotalShares > 0 && *req.Shares > comp.TotalShares {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "持股数不能超过该公司总股本"})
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

// GET /api/v1/feedbacks — 返回当前用户自己提交的所有反馈与未读回信数
func (a *API) ListMyFeedbacks(w http.ResponseWriter, r *http.Request) {
	openID := middleware.OpenIDFromContext(r.Context())
	list, err := a.store.ListUserFeedbacks(openID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	unread := 0
	for _, item := range list {
		if item.ReplyContent != "" && item.ReplyReadAt == "" {
			unread++
		}
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"feedbacks":        list,
		"unreadReplyCount": unread,
	})
}

// POST /api/v1/feedbacks/read — 将当前用户所有未读回信标为已读
func (a *API) MarkFeedbacksRead(w http.ResponseWriter, r *http.Request) {
	openID := middleware.OpenIDFromContext(r.Context())
	marked, err := a.store.MarkFeedbackRepliesRead(openID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"markedCount":      marked,
		"unreadReplyCount": 0,
	})
}

// GET /api/v1/admin/feedbacks — 开发者拉取全部用户反馈（需 X-Admin-Token 鉴权）
func (a *API) AdminListFeedbacks(w http.ResponseWriter, r *http.Request) {
	if !a.checkAdminAuth(w, r) {
		return
	}
	statusFilter := strings.ToLower(strings.TrimSpace(r.URL.Query().Get("status")))
	if statusFilter == "" {
		statusFilter = "all"
	}
	if statusFilter != "all" && statusFilter != "pending" && statusFilter != "replied" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid status filter (all|pending|replied)"})
		return
	}
	list, err := a.store.ListAllFeedbacks(statusFilter)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	for i := range list {
		list[i].MaskedOpenID = maskOpenID(list[i].OpenID)
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"feedbacks": list,
		"total":     len(list),
	})
}

// POST /api/v1/admin/feedbacks/reply — 开发者回复指定反馈并更新状态（需 X-Admin-Token 鉴权）
func (a *API) AdminReplyFeedback(w http.ResponseWriter, r *http.Request) {
	if !a.checkAdminAuth(w, r) {
		return
	}
	var req struct {
		ID           uint64 `json:"id"`
		ReplyContent string `json:"replyContent"`
		Status       string `json:"status"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid JSON body"})
		return
	}
	if req.ID == 0 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "id is required"})
		return
	}
	reply := strings.TrimSpace(req.ReplyContent)
	replyLen := utf8.RuneCountInString(reply)
	if replyLen == 0 || replyLen > 500 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "回信长度须在 1~500 字之间"})
		return
	}
	status := strings.TrimSpace(req.Status)
	if status == "" {
		status = model.FeedbackStatusAccepted
	}
	if !model.ValidFeedbackStatuses[status] {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "无效的状态值"})
		return
	}

	updated, err := a.store.ReplyFeedback(req.ID, reply, status)
	if err != nil {
		if errors.Is(err, store.ErrFeedbackNotFound) {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": "未找到该反馈记录"})
			return
		}
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	updated.MaskedOpenID = maskOpenID(updated.OpenID)
	writeJSON(w, http.StatusOK, updated)
}

// GET /api/v1/events — 返回当前用户持仓 > 0 公司最近 14 天内的已发布经营动态（支持可选 ?category=capital|product|mgmt、?days=1..14、?limit=）
func (a *API) ListEvents(w http.ResponseWriter, r *http.Request) {
	query := r.URL.Query()
	category := strings.ToLower(strings.TrimSpace(query.Get("category")))
	if category != "" && !model.ValidEventCategories[category] {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid category parameter"})
		return
	}

	days := MaxEventWindowDays
	if rawDays := strings.TrimSpace(query.Get("days")); rawDays != "" {
		v, err := strconv.Atoi(rawDays)
		if err != nil || v <= 0 {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid days parameter"})
			return
		}
		if v > MaxEventWindowDays {
			v = MaxEventWindowDays
		}
		days = v
	}
	cutoffDate := a.currentTime().AddDate(0, 0, -(days - 1)).Format("2006-01-02")

	limit := 30
	if rawLimit := strings.TrimSpace(query.Get("limit")); rawLimit != "" {
		v, err := strconv.Atoi(rawLimit)
		if err != nil || v <= 0 {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid limit parameter"})
			return
		}
		if v > 100 {
			v = 100
		}
		limit = v
	}

	openID := middleware.OpenIDFromContext(r.Context())
	st, err := a.store.GetOrInit(openID)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}

	allEvents, err := a.store.GetCompanyEvents()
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

	companyMap := make(map[string]model.Company, len(companies))
	for _, c := range companies {
		companyMap[c.ID] = c
	}
	fxMap := make(map[string]*big.Rat, len(fxRates))
	for _, fx := range fxRates {
		if rVal, ok := new(big.Rat).SetString(fx.RateToCNY); ok {
			fxMap[strings.ToUpper(fx.Currency)] = rVal
		}
	}

	matched := make([]model.EventFeedItem, 0, len(allEvents))
	for _, ev := range allEvents {
		if ev.Status != model.EventStatusPublished {
			continue
		}
		if ev.EventDate < cutoffDate {
			continue
		}
		shares := st.Holdings[ev.CompanyID]
		if shares == 0 {
			continue
		}
		if category != "" && ev.Category != category {
			continue
		}

		comp := companyMap[ev.CompanyID]
		item := model.EventFeedItem{
			ID:          ev.ID,
			CompanyID:   ev.CompanyID,
			CompanyCode: comp.Code,
			CompanyName: comp.Name,
			Category:    ev.Category,
			EventDate:   ev.EventDate,
			FactSummary: ev.FactSummary,
			OwnerTake:   ev.OwnerTake,
			UserShares:  shares,
			SourceName:  ev.SourceName,
			SourceURL:   ev.SourceURL,
		}

		// 个性化股东测算：分红落袋（big.Rat 精确计算）或回购注销增厚
		if ev.DividendPerShare != nil && *ev.DividendPerShare != "" {
			if dps, ok := new(big.Rat).SetString(*ev.DividendPerShare); ok && dps.Sign() > 0 {
				rate := big.NewRat(1, 1)
				if ev.DividendCurrency != nil {
					if rVal, exists := fxMap[strings.ToUpper(*ev.DividendCurrency)]; exists {
						rate = rVal
					}
				}
				sharesRat := new(big.Rat).SetUint64(shares)
				totalCny := new(big.Rat).Mul(new(big.Rat).Mul(sharesRat, dps), rate)
				item.UserDividendCny = totalCny.FloatString(2)
				item.UserImpactText = fmt.Sprintf(
					"折合你名下 %d 股，这次落袋 ¥%s",
					shares,
					formatYuanRounded(totalCny),
				)
			}
		} else if ev.BuybackCancelPct != nil && *ev.BuybackCancelPct != "" {
			if pct, ok := new(big.Rat).SetString(*ev.BuybackCancelPct); ok && pct.Sign() > 0 {
				item.UserImpactText = fmt.Sprintf(
					"你名下 %d 股的持股比例免费增厚约 %s%%",
					shares,
					pct.FloatString(2),
				)
			}
		}

		matched = append(matched, item)
	}

	sort.Slice(matched, func(i, j int) bool {
		if matched[i].EventDate != matched[j].EventDate {
			return matched[i].EventDate > matched[j].EventDate
		}
		return matched[i].ID > matched[j].ID
	})

	total := len(matched)
	if len(matched) > limit {
		matched = matched[:limit]
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"events":     matched,
		"total":      total,
		"windowDays": days,
	})
}

func formatUintWithCommas(n uint64) string {
	s := strconv.FormatUint(n, 10)
	if len(s) <= 3 {
		return s
	}
	var b strings.Builder
	rem := len(s) % 3
	if rem > 0 {
		b.WriteString(s[:rem])
		if len(s) > rem {
			b.WriteByte(',')
		}
	}
	for i := rem; i < len(s); i += 3 {
		if i > rem {
			b.WriteByte(',')
		}
		b.WriteString(s[i : i+3])
	}
	return b.String()
}

func formatYuanRounded(r *big.Rat) string {
	// 四舍五入到整数元，超过 1 元不拖小数位；小于 1 元保留 2 位
	one := big.NewRat(1, 1)
	if r.Cmp(one) < 0 {
		return r.FloatString(2)
	}
	half := big.NewRat(1, 2)
	rounded := new(big.Rat).Add(r, half)
	intPart := new(big.Int).Quo(rounded.Num(), rounded.Denom())
	return formatUintWithCommas(intPart.Uint64())
}
