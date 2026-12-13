package handler

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"cashcow-backend/internal/config"
	"cashcow-backend/internal/middleware"
	"cashcow-backend/internal/model"
	"cashcow-backend/internal/store"
)

type apiError struct {
	status  int
	code    string
	message string
}

func (e *apiError) Error() string {
	return e.code + ": " + e.message
}

type API struct {
	store        store.Store
	allowMockPay bool
	nowFunc      func() time.Time
}

func NewAPI(st store.Store) *API {
	return &API{
		store:        st,
		allowMockPay: true,
		nowFunc:      func() time.Time { return time.Now().UTC() },
	}
}

func NewAPIWithConfig(st store.Store, cfg config.Config) *API {
	return &API{
		store:        st,
		allowMockPay: cfg.AllowMockPay,
		nowFunc:      func() time.Time { return time.Now().UTC() },
	}
}

func (a *API) SetNowFunc(fn func() time.Time) {
	if fn != nil {
		a.nowFunc = fn
	}
}

func (a *API) now() time.Time {
	return a.nowFunc().UTC()
}

func NewRouter(api *API, allowDevAuth bool, devOpenID string) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/v1/health", api.Health)
	mux.HandleFunc("GET /api/v1/bootstrap", api.Bootstrap)
	mux.HandleFunc("PUT /api/v1/state", api.SyncState)

	// 20-Hole Punch Card REST API
	mux.HandleFunc("POST /api/v1/holdings/punch", api.PunchHolding)
	mux.HandleFunc("DELETE /api/v1/holdings/{companyId}", api.RemoveHolding)
	mux.HandleFunc("PATCH /api/v1/holdings/{companyId}/shares", api.UpdateShares)
	mux.HandleFunc("POST /api/v1/orders/punch-pack", api.CreatePunchPackOrder)
	mux.HandleFunc("POST /api/v1/webhooks/wxpay", api.WxPayWebhook)
	mux.HandleFunc("POST /api/v1/dev/reset", api.ResetDemo)

	return middleware.CORS(middleware.Auth(allowDevAuth, devOpenID)(mux))
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func writeError(w http.ResponseWriter, status int, code, msg string) {
	writeJSON(w, status, map[string]string{
		"code":  code,
		"error": msg,
	})
}

func handleStoreErr(w http.ResponseWriter, err error) {
	var ae *apiError
	if errors.As(err, &ae) {
		writeError(w, ae.status, ae.code, ae.message)
		return
	}
	writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
}

func randomHex(nBytes int) string {
	b := make([]byte, nBytes)
	if _, err := rand.Read(b); err != nil {
		return fmt.Sprintf("%x", time.Now().UnixNano())
	}
	return hex.EncodeToString(b)
}

func appendHoldingLog(st *model.UserGroupState, companyID string, delta, after int64, source, nowStr string) {
	var nextID int64 = 1
	if n := len(st.HoldingLogs); n > 0 {
		nextID = st.HoldingLogs[n-1].ID + 1
	}
	st.HoldingLogs = append(st.HoldingLogs, model.HoldingLog{
		ID:          nextID,
		CompanyID:   companyID,
		DeltaShares: delta,
		AfterShares: after,
		Source:      source,
		CreatedAt:   nowStr,
	})
}

func isSameCompanySet(a, b []string) bool {
	if len(a) != len(b) {
		return false
	}
	counts := make(map[string]int, len(a))
	for _, id := range a {
		counts[id]++
	}
	for _, id := range b {
		if counts[id] == 0 {
			return false
		}
		counts[id]--
	}
	return true
}

func (a *API) Health(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{
		"status":  "ok",
		"service": "cashcow-go-backend",
		"mode":    "local-json-sim",
		"time":    a.now().Format(time.RFC3339),
	})
}

// GET /api/v1/bootstrap
func (a *API) Bootstrap(w http.ResponseWriter, r *http.Request) {
	openID := middleware.OpenIDFromContext(r.Context())
	st, err := a.store.GetOrInit(openID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}
	writeJSON(w, http.StatusOK, st)
}

// PUT /api/v1/state — 同步非财务/非配额偏好状态（服务端强防篡改：忽略 purchasedBatches / punchHistory / 未授权增删持仓）
func (a *API) SyncState(w http.ResponseWriter, r *http.Request) {
	openID := middleware.OpenIDFromContext(r.Context())
	var incoming model.UserGroupState
	if err := json.NewDecoder(r.Body).Decode(&incoming); err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_REQUEST", "invalid JSON body")
		return
	}

	updated, err := a.store.UpdateUser(openID, func(st *model.UserGroupState) error {
		// 仅允许对当前已在柜公司做重排，禁止凭空增删公司
		if isSameCompanySet(st.Order, incoming.Order) {
			st.Order = append([]string{}, incoming.Order...)
		}
		// 仅同步偏好与非配额字段
		if incoming.SignedChecks != nil {
			st.SignedChecks = incoming.SignedChecks
		}
		if incoming.SignedBuybacks != nil {
			st.SignedBuybacks = incoming.SignedBuybacks
		}
		if incoming.ReadEvents != nil {
			st.ReadEvents = incoming.ReadEvents
		}
		if incoming.AwayMap != nil {
			st.AwayMap = incoming.AwayMap
		}
		if incoming.Postcards != nil {
			st.Postcards = incoming.Postcards
		}
		if incoming.VaultSpent >= 0 {
			st.VaultSpent = incoming.VaultSpent
		}
		if incoming.LifeBills != nil {
			st.LifeBills = incoming.LifeBills
		}
		// 严格忽略 incoming.PurchasedBatches / incoming.PunchHistory / incoming.Holdings / incoming.HoldingLogs
		return nil
	})
	if err != nil {
		handleStoreErr(w, err)
		return
	}
	writeJSON(w, http.StatusOK, updated)
}

// POST /api/v1/holdings/punch — 打孔新增持仓公司（含时间胶囊与 10 秒反悔撤销宽限期）
func (a *API) PunchHolding(w http.ResponseWriter, r *http.Request) {
	openID := middleware.OpenIDFromContext(r.Context())
	var req struct {
		CompanyID string `json:"companyId"`
		Shares    int64  `json:"shares"`
		BuyReason string `json:"buyReason"`
		Code      string `json:"code"`
		Name      string `json:"name"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_REQUEST", "invalid JSON body")
		return
	}

	companyID := strings.TrimSpace(req.CompanyID)
	if companyID == "" {
		writeError(w, http.StatusBadRequest, "INVALID_REQUEST", "missing companyId")
		return
	}

	meta, ok := model.CatalogMeta[companyID]
	if !ok {
		code := strings.TrimSpace(req.Code)
		name := strings.TrimSpace(req.Name)
		if code == "" || name == "" {
			writeError(w, http.StatusBadRequest, "UNKNOWN_COMPANY", "unknown companyId")
			return
		}
		meta = model.CompanyMeta{
			ID:            companyID,
			Code:          code,
			Name:          name,
			DemoAddShares: 100,
		}
	}

	buyReason := strings.TrimSpace(req.BuyReason)
	if utf8.RuneCountInString(buyReason) > model.MaxBuyReasonRunes {
		writeError(w, http.StatusBadRequest, "BUY_REASON_TOO_LONG", "买入理由最多 140 字")
		return
	}

	shares := req.Shares
	if shares < model.MinPunchShares {
		writeError(w, http.StatusBadRequest, "INVALID_SHARES", "持股数至少为 100 股（1 手起）")
		return
	}

	var punched model.PunchRecord
	updated, err := a.store.UpdateUser(openID, func(st *model.UserGroupState) error {
		for _, id := range st.Order {
			if id == companyID {
				return &apiError{
					status:  http.StatusConflict,
					code:    "ALREADY_IN_CABINET",
					message: "该公司已在展柜中，调整股数不会消耗打孔机会",
				}
			}
		}

		if len(st.Order) >= model.MaxActiveSlots {
			return &apiError{
				status:  http.StatusConflict,
				code:    "MAX_ACTIVE_SLOTS_REACHED",
				message: "展柜已达 20 槽上限，请先移出一家旧公司腾出展位",
			}
		}

		summary := model.ComputePunchCardSummary(st)
		if summary.RemainingPunches <= 0 {
			return &apiError{
				status:  http.StatusPaymentRequired,
				code:    "NO_REMAINING_PUNCHES",
				message: "当前打孔机会已用完，¥20 可买断 4 个卡槽",
			}
		}

		now := a.now()
		nowStr := now.Format(time.RFC3339)
		undoDeadline := now.Add(time.Duration(model.UndoWindowSeconds) * time.Second).Format(time.RFC3339)

		punched = model.PunchRecord{
			HoleIndex:    len(st.PunchHistory) + 1,
			CompanyID:    meta.ID,
			Code:         meta.Code,
			Name:         meta.Name,
			Date:         now.Format("2006-01-02"),
			Active:       true,
			BuyReason:    buyReason,
			PunchedAt:    nowStr,
			UndoDeadline: undoDeadline,
		}

		st.Order = append(st.Order, meta.ID)
		st.Holdings[meta.ID] = shares
		st.PunchHistory = append(st.PunchHistory, punched)
		appendHoldingLog(st, meta.ID, shares, shares, "punch", nowStr)
		return nil
	})
	if err != nil {
		handleStoreErr(w, err)
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"punched":   punched,
		"punchCard": updated.PunchCard,
		"state":     updated,
	})
}

// DELETE /api/v1/holdings/{companyId}?undo=true|false — 移出公司（含 10 秒反悔撤销）
func (a *API) RemoveHolding(w http.ResponseWriter, r *http.Request) {
	openID := middleware.OpenIDFromContext(r.Context())
	companyID := strings.TrimSpace(r.PathValue("companyId"))
	if companyID == "" {
		writeError(w, http.StatusBadRequest, "INVALID_REQUEST", "missing companyId")
		return
	}

	undo := r.URL.Query().Get("undo") == "true"

	updated, err := a.store.UpdateUser(openID, func(st *model.UserGroupState) error {
		orderIdx := -1
		for i, id := range st.Order {
			if id == companyID {
				orderIdx = i
				break
			}
		}
		if orderIdx < 0 {
			return &apiError{
				status:  http.StatusNotFound,
				code:    "HOLDING_NOT_FOUND",
				message: "该公司当前不在展柜中",
			}
		}

		punchIdx := -1
		for i := len(st.PunchHistory) - 1; i >= 0; i-- {
			if st.PunchHistory[i].CompanyID == companyID && st.PunchHistory[i].Active {
				punchIdx = i
				break
			}
		}

		now := a.now()
		nowStr := now.Format(time.RFC3339)
		oldShares := st.Holdings[companyID]

		if undo {
			if punchIdx < 0 || st.PunchHistory[punchIdx].UndoDeadline == "" {
				return &apiError{
					status:  http.StatusConflict,
					code:    "UNDO_WINDOW_EXPIRED",
					message: "已超过 10 秒反悔撤销宽限期，该孔已落印定格",
				}
			}
			deadline, pErr := time.Parse(time.RFC3339, st.PunchHistory[punchIdx].UndoDeadline)
			if pErr != nil || !now.Before(deadline) {
				return &apiError{
					status:  http.StatusConflict,
					code:    "UNDO_WINDOW_EXPIRED",
					message: "已超过 10 秒反悔撤销宽限期，该孔已落印定格",
				}
			}

			st.Order = append(st.Order[:orderIdx], st.Order[orderIdx+1:]...)
			st.Holdings[companyID] = 0
			delete(st.AwayMap, companyID)

			// 删除该条打孔记录并保持剩余孔位编号连续
			st.PunchHistory = append(st.PunchHistory[:punchIdx], st.PunchHistory[punchIdx+1:]...)
			for i := range st.PunchHistory {
				st.PunchHistory[i].HoleIndex = i + 1
			}
			appendHoldingLog(st, companyID, -oldShares, 0, "undo", nowStr)
			return nil
		}

		// 常规移出：腾出展柜位，永久保留「已移出」印记，不返还打孔次数
		st.Order = append(st.Order[:orderIdx], st.Order[orderIdx+1:]...)
		st.Holdings[companyID] = 0
		delete(st.AwayMap, companyID)
		if punchIdx >= 0 {
			st.PunchHistory[punchIdx].Active = false
			st.PunchHistory[punchIdx].RemovedAt = nowStr
			st.PunchHistory[punchIdx].UndoDeadline = ""
		}
		appendHoldingLog(st, companyID, -oldShares, 0, "remove", nowStr)
		return nil
	})
	if err != nil {
		handleStoreErr(w, err)
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"companyId":     companyID,
		"undone":        undo,
		"refundedPunch": undo,
		"punchCard":     updated.PunchCard,
		"state":         updated,
	})
}

// PATCH /api/v1/holdings/{companyId}/shares — 增减股数 / 分红复投（免耗孔）
func (a *API) UpdateShares(w http.ResponseWriter, r *http.Request) {
	openID := middleware.OpenIDFromContext(r.Context())
	companyID := strings.TrimSpace(r.PathValue("companyId"))
	if companyID == "" {
		writeError(w, http.StatusBadRequest, "INVALID_REQUEST", "missing companyId")
		return
	}

	var req struct {
		Shares int64  `json:"shares"`
		Source string `json:"source"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_REQUEST", "invalid JSON body")
		return
	}
	if req.Shares <= 0 {
		writeError(w, http.StatusBadRequest, "INVALID_SHARES", "持股数必须为正整数，清仓请使用移出或撤销录入")
		return
	}
	source := strings.TrimSpace(req.Source)
	if source == "" {
		source = "manual"
	}
	if source != "manual" && source != "reinvest" {
		writeError(w, http.StatusBadRequest, "INVALID_REQUEST", "source must be manual or reinvest")
		return
	}

	var delta int64
	updated, err := a.store.UpdateUser(openID, func(st *model.UserGroupState) error {
		inCabinet := false
		for _, id := range st.Order {
			if id == companyID {
				inCabinet = true
				break
			}
		}
		if !inCabinet {
			return &apiError{
				status:  http.StatusNotFound,
				code:    "HOLDING_NOT_FOUND",
				message: "该公司当前不在展柜中",
			}
		}

		oldShares := st.Holdings[companyID]
		delta = req.Shares - oldShares
		st.Holdings[companyID] = req.Shares
		appendHoldingLog(st, companyID, delta, req.Shares, source, a.now().Format(time.RFC3339))
		return nil
	})
	if err != nil {
		handleStoreErr(w, err)
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"companyId":   companyID,
		"shares":      req.Shares,
		"deltaShares": delta,
		"source":      source,
		"punchCard":   updated.PunchCard,
		"state":       updated,
	})
}

// POST /api/v1/orders/punch-pack — 创建 ¥20 / 4 孔买断订单（支持本地 mock_paid 与微信支付 v3 预下单）
func (a *API) CreatePunchPackOrder(w http.ResponseWriter, r *http.Request) {
	openID := middleware.OpenIDFromContext(r.Context())
	var req struct {
		Batches int  `json:"batches"`
		MockPay bool `json:"mockPay"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil && !errors.Is(err, io.EOF) {
		writeError(w, http.StatusBadRequest, "INVALID_REQUEST", "invalid JSON body")
		return
	}
	if req.Batches == 0 {
		req.Batches = 1
	}
	if req.Batches != 1 {
		writeError(w, http.StatusBadRequest, "INVALID_REQUEST", "batches must be 1")
		return
	}

	useMock := req.MockPay && a.allowMockPay
	now := a.now()
	nowStr := now.Format(time.RFC3339)

	order, updated, err := a.store.CreateOrder(openID, func(st *model.UserGroupState) (*model.PunchOrder, bool, error) {
		summary := model.ComputePunchCardSummary(st)
		if summary.BuyPackMode == "not_needed" {
			return nil, false, &apiError{
				status:  http.StatusConflict,
				code:    "PUNCHES_STILL_AVAILABLE",
				message: "当前仍有可用打孔机会，无需重复购买补孔包",
			}
		}

		outTradeNo := "CC" + now.Format("20060102150405") + randomHex(4)
		o := &model.PunchOrder{
			OutTradeNo: outTradeNo,
			OpenID:     openID,
			Batches:    req.Batches,
			PackMode:   summary.BuyPackMode,
			AmountCNY:  model.PackPriceCNY * req.Batches,
			PayChannel: "wxpay_jsapi",
			Status:     "pending",
			CreatedAt:  nowStr,
		}
		if useMock {
			o.PayChannel = "mock"
			o.Status = "paid"
			o.WxTxID = "MOCK_" + outTradeNo
			o.PaidAt = nowStr
			return o, true, nil
		}
		return o, false, nil
	})
	if err != nil {
		handleStoreErr(w, err)
		return
	}

	if useMock {
		writeJSON(w, http.StatusOK, map[string]any{
			"outTradeNo": order.OutTradeNo,
			"status":     "mock_paid",
			"packMode":   order.PackMode,
			"batches":    order.Batches,
			"amountCny":  order.AmountCNY,
			"punchCard":  updated.PunchCard,
			"state":      updated,
		})
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"outTradeNo": order.OutTradeNo,
		"status":     "pending",
		"packMode":   order.PackMode,
		"batches":    order.Batches,
		"amountCny":  order.AmountCNY,
		"wxPayParams": map[string]string{
			"timeStamp": strconv.FormatInt(now.Unix(), 10),
			"nonceStr":  randomHex(6),
			"package":   "prepay_id=wx_stub_" + order.OutTradeNo,
			"signType":  "RSA",
			"paySign":   "stub_signature",
		},
		"punchCard": updated.PunchCard,
	})
}

// POST /api/v1/webhooks/wxpay — 微信支付 v3 异步回调（幂等入账，跳过用户 OpenID 鉴权）
func (a *API) WxPayWebhook(w http.ResponseWriter, r *http.Request) {
	var req struct {
		OutTradeNo    string `json:"out_trade_no"`
		TransactionID string `json:"transaction_id"`
		TradeState    string `json:"trade_state"`
		Amount        struct {
			Total    int    `json:"total"`
			Currency string `json:"currency"`
		} `json:"amount"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_REQUEST", "invalid JSON body")
		return
	}

	outTradeNo := strings.TrimSpace(req.OutTradeNo)
	txID := strings.TrimSpace(req.TransactionID)
	if outTradeNo == "" || txID == "" || req.TradeState != "SUCCESS" {
		writeError(w, http.StatusBadRequest, "INVALID_REQUEST", "missing out_trade_no, transaction_id, or trade_state != SUCCESS")
		return
	}

	order, alreadyProcessed, err := a.store.ProcessWxPayWebhook(
		outTradeNo,
		txID,
		req.Amount.Total,
		a.now().Format(time.RFC3339),
	)
	if err != nil {
		switch {
		case errors.Is(err, store.ErrOrderNotFound):
			writeError(w, http.StatusNotFound, "ORDER_NOT_FOUND", "order not found")
		case errors.Is(err, store.ErrAmountMismatch):
			writeError(w, http.StatusBadRequest, "AMOUNT_MISMATCH", "payment amount does not match order")
		default:
			writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		}
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"code":             "SUCCESS",
		"message":          "OK",
		"outTradeNo":       order.OutTradeNo,
		"alreadyProcessed": alreadyProcessed,
	})
}

// POST /api/v1/dev/reset?mode=empty|demo — 重置本地数据（默认 empty：0 持仓 4 免费孔；传 mode=demo 重置为 4 家示例持仓）
func (a *API) ResetDemo(w http.ResponseWriter, r *http.Request) {
	openID := middleware.OpenIDFromContext(r.Context())
	mode := r.URL.Query().Get("mode")
	if mode != "demo" {
		mode = "empty"
	}
	st, err := a.store.Reset(openID, mode)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}
	writeJSON(w, http.StatusOK, st)
}
