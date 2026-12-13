package handler_test

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"
	"time"

	"cashcow-backend/internal/handler"
	"cashcow-backend/internal/model"
	"cashcow-backend/internal/store"
)

type testEnv struct {
	api     *handler.API
	router  http.Handler
	mu      sync.Mutex
	curTime time.Time
}

func newTestEnv(t *testing.T, allowDevAuth bool) *testEnv {
	t.Helper()
	st, err := store.NewLocalJSONStore(t.TempDir())
	if err != nil {
		t.Fatalf("NewLocalJSONStore failed: %v", err)
	}
	api := handler.NewAPI(st)
	env := &testEnv{
		api:     api,
		router:  handler.NewRouter(api, allowDevAuth, "test-openid"),
		curTime: time.Date(2026, 12, 13, 6, 0, 0, 0, time.UTC),
	}
	api.SetNowFunc(func() time.Time {
		env.mu.Lock()
		defer env.mu.Unlock()
		return env.curTime
	})
	return env
}

func (e *testEnv) advance(d time.Duration) {
	e.mu.Lock()
	defer e.mu.Unlock()
	e.curTime = e.curTime.Add(d)
}

func (e *testEnv) doJSON(t *testing.T, method, path string, body any, headers map[string]string) *httptest.ResponseRecorder {
	t.Helper()
	var buf bytes.Buffer
	if body != nil {
		if err := json.NewEncoder(&buf).Encode(body); err != nil {
			t.Fatalf("encode body: %v", err)
		}
	}
	req := httptest.NewRequest(method, path, &buf)
	req.Header.Set("Content-Type", "application/json")
	for k, v := range headers {
		req.Header.Set(k, v)
	}
	rec := httptest.NewRecorder()
	e.router.ServeHTTP(rec, req)
	return rec
}

func decodeMap(t *testing.T, rec *httptest.ResponseRecorder) map[string]any {
	t.Helper()
	var m map[string]any
	if err := json.Unmarshal(rec.Body.Bytes(), &m); err != nil {
		t.Fatalf("unmarshal response (%d %s): %v", rec.Code, rec.Body.String(), err)
	}
	return m
}

func TestOnboardingAndResetEmptyPersists(t *testing.T) {
	env := newTestEnv(t, true)

	// Brand-new user immediately sees 0 holdings and 4 free slots on first bootstrap
	rec := env.doJSON(t, http.MethodGet, "/api/v1/bootstrap", nil, nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d: %s", rec.Code, rec.Body.String())
	}

	var st model.UserGroupState
	if err := json.Unmarshal(rec.Body.Bytes(), &st); err != nil {
		t.Fatalf("unmarshal: %v", err)
	}
	if st.PunchCard == nil || !st.PunchCard.NeedsOnboarding {
		t.Fatalf("expected needsOnboarding=true, got %+v", st.PunchCard)
	}
	if st.PunchCard.ActiveCount != 0 || st.PunchCard.RemainingPunches != 4 || st.PunchCard.BuyPackMode != "expand" {
		t.Fatalf("unexpected punchCard summary: %+v", st.PunchCard)
	}

	// Explicit reset?mode=empty also persists cleanly
	recReset := env.doJSON(t, http.MethodPost, "/api/v1/dev/reset?mode=empty", nil, nil)
	if recReset.Code != http.StatusOK {
		t.Fatalf("reset empty failed: %d", recReset.Code)
	}

	// Ensure subsequent bootstrap preserves empty state (does not re-seed demo data)
	rec2 := env.doJSON(t, http.MethodGet, "/api/v1/bootstrap", nil, nil)
	if rec2.Code != http.StatusOK {
		t.Fatalf("bootstrap failed: %d", rec2.Code)
	}
	var st2 model.UserGroupState
	_ = json.Unmarshal(rec2.Body.Bytes(), &st2)
	if !st2.PunchCard.NeedsOnboarding || len(st2.Order) != 0 {
		t.Fatalf("expected persisted empty state, got order=%v punchCard=%+v", st2.Order, st2.PunchCard)
	}
}

func TestPunchUndoGraceWindowAndPermanentRemove(t *testing.T) {
	env := newTestEnv(t, true)
	env.doJSON(t, http.MethodPost, "/api/v1/dev/reset?mode=empty", nil, nil)

	// 1. Validation: buyReason > 140 runes
	tooLong := strings.Repeat("好", 141)
	rec := env.doJSON(t, http.MethodPost, "/api/v1/holdings/punch", map[string]any{
		"companyId": "moutai",
		"shares":    100,
		"buyReason": tooLong,
	}, nil)
	if rec.Code != http.StatusBadRequest || decodeMap(t, rec)["code"] != "BUY_REASON_TOO_LONG" {
		t.Fatalf("expected 400 BUY_REASON_TOO_LONG, got %d %s", rec.Code, rec.Body.String())
	}

	// 2. Validation: unknown company without code & name
	rec = env.doJSON(t, http.MethodPost, "/api/v1/holdings/punch", map[string]any{
		"companyId": "unknown_co",
		"shares":    100,
	}, nil)
	if rec.Code != http.StatusBadRequest || decodeMap(t, rec)["code"] != "UNKNOWN_COMPANY" {
		t.Fatalf("expected 400 UNKNOWN_COMPANY, got %d %s", rec.Code, rec.Body.String())
	}

	// 2b. Validation: shares < 100 (omitted, 0, or 50) -> 400 INVALID_SHARES
	for _, payload := range []map[string]any{
		{"companyId": "moutai"},
		{"companyId": "moutai", "shares": 0},
		{"companyId": "moutai", "shares": 50},
	} {
		rec = env.doJSON(t, http.MethodPost, "/api/v1/holdings/punch", payload, nil)
		if rec.Code != http.StatusBadRequest || decodeMap(t, rec)["code"] != "INVALID_SHARES" {
			t.Fatalf("expected 400 INVALID_SHARES for payload %v, got %d %s", payload, rec.Code, rec.Body.String())
		}
	}

	// 3. Punch Hole #1
	rec = env.doJSON(t, http.MethodPost, "/api/v1/holdings/punch", map[string]any{
		"companyId": "moutai",
		"shares":    500,
		"buyReason": "赤水河护城河，拿满十年",
	}, nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("punch failed: %d %s", rec.Code, rec.Body.String())
	}
	var punchResp struct {
		Punched   model.PunchRecord      `json:"punched"`
		PunchCard model.PunchCardSummary `json:"punchCard"`
		State     model.UserGroupState   `json:"state"`
	}
	_ = json.Unmarshal(rec.Body.Bytes(), &punchResp)
	if punchResp.Punched.HoleIndex != 1 || punchResp.Punched.BuyReason != "赤水河护城河，拿满十年" {
		t.Fatalf("unexpected punched record: %+v", punchResp.Punched)
	}
	if punchResp.PunchCard.ActiveCount != 1 || punchResp.PunchCard.RemainingPunches != 3 || punchResp.PunchCard.NeedsOnboarding || punchResp.PunchCard.UndoWindowSeconds != 10 {
		t.Fatalf("unexpected punchCard after punch #1: %+v", punchResp.PunchCard)
	}
	punchedAt, _ := time.Parse(time.RFC3339, punchResp.Punched.PunchedAt)
	undoDeadline, _ := time.Parse(time.RFC3339, punchResp.Punched.UndoDeadline)
	if undoDeadline.Sub(punchedAt) != 10*time.Second {
		t.Fatalf("expected 10s undo window, got %v", undoDeadline.Sub(punchedAt))
	}

	// 4. Duplicate punch of same active company -> 409 ALREADY_IN_CABINET
	rec = env.doJSON(t, http.MethodPost, "/api/v1/holdings/punch", map[string]any{
		"companyId": "moutai",
		"shares":    100,
	}, nil)
	if rec.Code != http.StatusConflict || decodeMap(t, rec)["code"] != "ALREADY_IN_CABINET" {
		t.Fatalf("expected 409 ALREADY_IN_CABINET, got %d %s", rec.Code, rec.Body.String())
	}

	// 5. Undo within 10 seconds (at +5s) -> refunds punch
	env.advance(5 * time.Second)
	rec = env.doJSON(t, http.MethodDelete, "/api/v1/holdings/moutai?undo=true", nil, nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("undo within 10s grace window failed: %d %s", rec.Code, rec.Body.String())
	}
	var delResp struct {
		CompanyID     string                 `json:"companyId"`
		Undone        bool                   `json:"undone"`
		RefundedPunch bool                   `json:"refundedPunch"`
		PunchCard     model.PunchCardSummary `json:"punchCard"`
		State         model.UserGroupState   `json:"state"`
	}
	_ = json.Unmarshal(rec.Body.Bytes(), &delResp)
	if !delResp.Undone || !delResp.RefundedPunch {
		t.Fatalf("expected undone=true refundedPunch=true, got %+v", delResp)
	}
	if delResp.PunchCard.ActiveCount != 0 || delResp.PunchCard.TotalPunchesUsed != 0 || delResp.PunchCard.RemainingPunches != 4 {
		t.Fatalf("expected full punch refund, got %+v", delResp.PunchCard)
	}

	// 6. Re-punch moutai, advance 10s -> ?undo=true fails with 409 UNDO_WINDOW_EXPIRED
	rec = env.doJSON(t, http.MethodPost, "/api/v1/holdings/punch", map[string]any{
		"companyId": "moutai",
		"shares":    900,
		"buyReason": "再次确认买入理由",
	}, nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("re-punch failed: %d", rec.Code)
	}
	env.advance(10 * time.Second)
	rec = env.doJSON(t, http.MethodDelete, "/api/v1/holdings/moutai?undo=true", nil, nil)
	if rec.Code != http.StatusConflict || decodeMap(t, rec)["code"] != "UNDO_WINDOW_EXPIRED" {
		t.Fatalf("expected 409 UNDO_WINDOW_EXPIRED, got %d %s", rec.Code, rec.Body.String())
	}

	// 7. Normal delete after 10 seconds -> permanent removed stamp, NO refund
	rec = env.doJSON(t, http.MethodDelete, "/api/v1/holdings/moutai", nil, nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("normal delete failed: %d %s", rec.Code, rec.Body.String())
	}
	_ = json.Unmarshal(rec.Body.Bytes(), &delResp)
	if delResp.Undone || delResp.RefundedPunch {
		t.Fatalf("expected undone=false refundedPunch=false, got %+v", delResp)
	}
	if delResp.PunchCard.ActiveCount != 0 || delResp.PunchCard.TotalPunchesUsed != 1 || delResp.PunchCard.RemainingPunches != 3 {
		t.Fatalf("expected permanent stamp without refund, got %+v", delResp.PunchCard)
	}
	if len(delResp.State.PunchHistory) != 1 || delResp.State.PunchHistory[0].Active || delResp.State.PunchHistory[0].RemovedAt == "" {
		t.Fatalf("expected inactive history record with removedAt, got %+v", delResp.State.PunchHistory)
	}

	// 8. Re-punching previously removed company consumes a new hole while keeping old stamp
	rec = env.doJSON(t, http.MethodPost, "/api/v1/holdings/punch", map[string]any{
		"companyId": "moutai",
		"shares":    1000,
	}, nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("re-punch after remove failed: %d %s", rec.Code, rec.Body.String())
	}
	_ = json.Unmarshal(rec.Body.Bytes(), &punchResp)
	if punchResp.Punched.HoleIndex != 2 || len(punchResp.State.PunchHistory) != 2 {
		t.Fatalf("expected holeIndex=2 and 2 history records, got %+v", punchResp.State.PunchHistory)
	}
	if punchResp.State.PunchHistory[0].Active || !punchResp.State.PunchHistory[1].Active {
		t.Fatalf("expected first record inactive and second active: %+v", punchResp.State.PunchHistory)
	}
}

func TestUpdateSharesDoesNotConsumePunches(t *testing.T) {
	env := newTestEnv(t, true)
	// Seed 4 demo holdings (0 remaining punches)
	env.doJSON(t, http.MethodPost, "/api/v1/dev/reset?mode=demo", nil, nil)
	rec := env.doJSON(t, http.MethodPatch, "/api/v1/holdings/moutai/shares", map[string]any{
		"shares": 0,
	}, nil)
	if rec.Code != http.StatusBadRequest || decodeMap(t, rec)["code"] != "INVALID_SHARES" {
		t.Fatalf("expected 400 INVALID_SHARES, got %d %s", rec.Code, rec.Body.String())
	}

	rec = env.doJSON(t, http.MethodPatch, "/api/v1/holdings/cypc/shares", map[string]any{
		"shares": 1000,
	}, nil)
	if rec.Code != http.StatusNotFound || decodeMap(t, rec)["code"] != "HOLDING_NOT_FOUND" {
		t.Fatalf("expected 404 HOLDING_NOT_FOUND, got %d %s", rec.Code, rec.Body.String())
	}

	rec = env.doJSON(t, http.MethodPatch, "/api/v1/holdings/moutai/shares", map[string]any{
		"shares": 1200,
		"source": "reinvest",
	}, nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("patch shares failed: %d %s", rec.Code, rec.Body.String())
	}
	var resp struct {
		CompanyID   string                 `json:"companyId"`
		Shares      int64                  `json:"shares"`
		DeltaShares int64                  `json:"deltaShares"`
		Source      string                 `json:"source"`
		PunchCard   model.PunchCardSummary `json:"punchCard"`
		State       model.UserGroupState   `json:"state"`
	}
	_ = json.Unmarshal(rec.Body.Bytes(), &resp)
	if resp.Shares != 1200 || resp.DeltaShares != 300 || resp.Source != "reinvest" {
		t.Fatalf("unexpected share update resp: %+v", resp)
	}
	if resp.PunchCard.TotalPunchesUsed != 4 || resp.PunchCard.RemainingPunches != 0 {
		t.Fatalf("shares update must not touch punchCard: %+v", resp.PunchCard)
	}
	if len(resp.State.HoldingLogs) == 0 || resp.State.HoldingLogs[len(resp.State.HoldingLogs)-1].Source != "reinvest" {
		t.Fatalf("expected reinvest holding log, got %+v", resp.State.HoldingLogs)
	}
}

func TestFull20HoleLifecycleCapAndPost20Refill(t *testing.T) {
	env := newTestEnv(t, true)
	env.doJSON(t, http.MethodPost, "/api/v1/dev/reset?mode=empty", nil, nil)

	punchCompany := func(idx int) *httptest.ResponseRecorder {
		return env.doJSON(t, http.MethodPost, "/api/v1/holdings/punch", map[string]any{
			"companyId": fmt.Sprintf("co_%02d", idx),
			"code":      fmt.Sprintf("6000%02d.SH", idx),
			"name":      fmt.Sprintf("优质实业%02d", idx),
			"shares":    1000,
			"buyReason": fmt.Sprintf("第%d孔买入理由", idx),
		}, nil)
	}

	// Punch 4 free slots
	for i := 1; i <= 4; i++ {
		if rec := punchCompany(i); rec.Code != http.StatusOK {
			t.Fatalf("free punch %d failed: %d %s", i, rec.Code, rec.Body.String())
		}
	}

	// 5th punch must fail with 402 NO_REMAINING_PUNCHES
	if rec := punchCompany(5); rec.Code != http.StatusPaymentRequired || decodeMap(t, rec)["code"] != "NO_REMAINING_PUNCHES" {
		t.Fatalf("expected 402 NO_REMAINING_PUNCHES, got %d %s", rec.Code, rec.Body.String())
	}

	// Expand 4 -> 8 -> 12 -> 16 -> 20 (4 packs)
	for batch := 1; batch <= 4; batch++ {
		rec := env.doJSON(t, http.MethodPost, "/api/v1/orders/punch-pack", map[string]any{
			"batches": 1,
			"mockPay": true,
		}, nil)
		if rec.Code != http.StatusOK {
			t.Fatalf("pack %d failed: %d %s", batch, rec.Code, rec.Body.String())
		}
		m := decodeMap(t, rec)
		if m["status"] != "mock_paid" || m["packMode"] != "expand" {
			t.Fatalf("expected mock_paid/expand for batch %d, got %v", batch, m)
		}
		start := batch*4 + 1
		end := start + 3
		for i := start; i <= end; i++ {
			if pRec := punchCompany(i); pRec.Code != http.StatusOK {
				t.Fatalf("punch %d failed: %d %s", i, pRec.Code, pRec.Body.String())
			}
		}
	}

	// Now at 20 active slots, 20 used punches, 0 remaining
	if rec := punchCompany(21); rec.Code != http.StatusConflict || decodeMap(t, rec)["code"] != "MAX_ACTIVE_SLOTS_REACHED" {
		t.Fatalf("expected 409 MAX_ACTIVE_SLOTS_REACHED at 20 active slots, got %d %s", rec.Code, rec.Body.String())
	}

	// Advance past 10s undo window and permanently remove co_01 to free 1 cabinet slot
	env.advance(11 * time.Second)
	if rec := env.doJSON(t, http.MethodDelete, "/api/v1/holdings/co_01", nil, nil); rec.Code != http.StatusOK {
		t.Fatalf("remove co_01 failed: %d %s", rec.Code, rec.Body.String())
	}

	// Active=19, remaining=0 -> punching replacement co_21 requires refill pack
	if rec := punchCompany(21); rec.Code != http.StatusPaymentRequired || decodeMap(t, rec)["code"] != "NO_REMAINING_PUNCHES" {
		t.Fatalf("expected 402 NO_REMAINING_PUNCHES after remove with 0 remaining, got %d %s", rec.Code, rec.Body.String())
	}

	// Buy post-20 refill pack
	rec := env.doJSON(t, http.MethodPost, "/api/v1/orders/punch-pack", map[string]any{
		"batches": 1,
		"mockPay": true,
	}, nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("refill pack failed: %d %s", rec.Code, rec.Body.String())
	}
	var refillResp struct {
		Status    string                 `json:"status"`
		PackMode  string                 `json:"packMode"`
		PunchCard model.PunchCardSummary `json:"punchCard"`
	}
	_ = json.Unmarshal(rec.Body.Bytes(), &refillResp)
	if refillResp.PackMode != "refill" || refillResp.PunchCard.TotalPunchCapacity != 24 || refillResp.PunchCard.CabinetSlotCap != 20 || refillResp.PunchCard.RemainingPunches != 4 || refillResp.PunchCard.CanBuyPack {
		t.Fatalf("unexpected refill summary: %+v", refillResp)
	}

	// Attempting to buy another refill pack while remainingPunches > 0 -> 409 PUNCHES_STILL_AVAILABLE
	rec = env.doJSON(t, http.MethodPost, "/api/v1/orders/punch-pack", map[string]any{
		"batches": 1,
		"mockPay": true,
	}, nil)
	if rec.Code != http.StatusConflict || decodeMap(t, rec)["code"] != "PUNCHES_STILL_AVAILABLE" {
		t.Fatalf("expected 409 PUNCHES_STILL_AVAILABLE, got %d %s", rec.Code, rec.Body.String())
	}

	// Punch replacement co_21 -> active=20, used=21, remaining=3
	if rec := punchCompany(21); rec.Code != http.StatusOK {
		t.Fatalf("replacement punch co_21 failed: %d %s", rec.Code, rec.Body.String())
	}

	// Even with remaining=3, activeCount==20 still enforces 20-slot cabinet cap!
	if rec := punchCompany(22); rec.Code != http.StatusConflict || decodeMap(t, rec)["code"] != "MAX_ACTIVE_SLOTS_REACHED" {
		t.Fatalf("expected 409 MAX_ACTIVE_SLOTS_REACHED when active=20 & remaining=3, got %d %s", rec.Code, rec.Body.String())
	}
}

func TestWxPayOrderAndWebhookIdempotency(t *testing.T) {
	// allowDevAuth=false proves /api/v1/webhooks/wxpay bypasses X-WX-OPENID auth
	env := newTestEnv(t, false)
	userHeader := map[string]string{"X-WX-OPENID": "wx-user-001"}

	// Create pending order (mockPay=false)
	rec := env.doJSON(t, http.MethodPost, "/api/v1/orders/punch-pack", map[string]any{
		"batches": 1,
		"mockPay": false,
	}, userHeader)
	if rec.Code != http.StatusOK {
		t.Fatalf("create pending order failed: %d %s", rec.Code, rec.Body.String())
	}
	orderResp := decodeMap(t, rec)
	if orderResp["status"] != "pending" || orderResp["wxPayParams"] == nil {
		t.Fatalf("expected pending order with wxPayParams, got %v", orderResp)
	}
	outTradeNo := orderResp["outTradeNo"].(string)

	// Webhook with unknown order -> 404 ORDER_NOT_FOUND (no auth header!)
	rec = env.doJSON(t, http.MethodPost, "/api/v1/webhooks/wxpay", map[string]any{
		"out_trade_no":   "NO_SUCH_ORDER",
		"transaction_id": "tx_999",
		"trade_state":    "SUCCESS",
		"amount":         map[string]any{"total": 2000, "currency": "CNY"},
	}, nil)
	if rec.Code != http.StatusNotFound || decodeMap(t, rec)["code"] != "ORDER_NOT_FOUND" {
		t.Fatalf("expected 404 ORDER_NOT_FOUND, got %d %s", rec.Code, rec.Body.String())
	}

	// Webhook with wrong amount -> 400 AMOUNT_MISMATCH
	rec = env.doJSON(t, http.MethodPost, "/api/v1/webhooks/wxpay", map[string]any{
		"out_trade_no":   outTradeNo,
		"transaction_id": "tx_001",
		"trade_state":    "SUCCESS",
		"amount":         map[string]any{"total": 100, "currency": "CNY"},
	}, nil)
	if rec.Code != http.StatusBadRequest || decodeMap(t, rec)["code"] != "AMOUNT_MISMATCH" {
		t.Fatalf("expected 400 AMOUNT_MISMATCH, got %d %s", rec.Code, rec.Body.String())
	}

	// Valid webhook -> credits purchasedBatches once
	rec = env.doJSON(t, http.MethodPost, "/api/v1/webhooks/wxpay", map[string]any{
		"out_trade_no":   outTradeNo,
		"transaction_id": "tx_001",
		"trade_state":    "SUCCESS",
		"amount":         map[string]any{"total": 2000, "currency": "CNY"},
	}, nil)
	if rec.Code != http.StatusOK || decodeMap(t, rec)["alreadyProcessed"] != false {
		t.Fatalf("expected first webhook 200 alreadyProcessed=false, got %d %s", rec.Code, rec.Body.String())
	}

	// Duplicate webhook -> idempotent, alreadyProcessed=true, no double credit
	rec = env.doJSON(t, http.MethodPost, "/api/v1/webhooks/wxpay", map[string]any{
		"out_trade_no":   outTradeNo,
		"transaction_id": "tx_001",
		"trade_state":    "SUCCESS",
		"amount":         map[string]any{"total": 2000, "currency": "CNY"},
	}, nil)
	if rec.Code != http.StatusOK || decodeMap(t, rec)["alreadyProcessed"] != true {
		t.Fatalf("expected duplicate webhook alreadyProcessed=true, got %d %s", rec.Code, rec.Body.String())
	}

	// Create a second pending order and attempt to replay the same transaction_id -> idempotently ignored
	rec2 := env.doJSON(t, http.MethodPost, "/api/v1/orders/punch-pack", map[string]any{
		"batches": 1,
		"mockPay": false,
	}, userHeader)
	outTradeNo2 := decodeMap(t, rec2)["outTradeNo"].(string)
	recReplay := env.doJSON(t, http.MethodPost, "/api/v1/webhooks/wxpay", map[string]any{
		"out_trade_no":   outTradeNo2,
		"transaction_id": "tx_001",
		"trade_state":    "SUCCESS",
		"amount":         map[string]any{"total": 2000, "currency": "CNY"},
	}, nil)
	if recReplay.Code != http.StatusOK || decodeMap(t, recReplay)["alreadyProcessed"] != true {
		t.Fatalf("expected tx_id replay alreadyProcessed=true, got %d %s", recReplay.Code, recReplay.Body.String())
	}

	// Verify user purchasedBatches is strictly 1
	boot := env.doJSON(t, http.MethodGet, "/api/v1/bootstrap", nil, userHeader)
	var st model.UserGroupState
	_ = json.Unmarshal(boot.Body.Bytes(), &st)
	if st.PurchasedBatches != 1 || st.PunchCard.TotalPunchCapacity != 8 {
		t.Fatalf("expected purchasedBatches=1 capacity=8, got batches=%d punchCard=%+v", st.PurchasedBatches, st.PunchCard)
	}
}

func TestSyncStateAntiTamper(t *testing.T) {
	env := newTestEnv(t, true)
	env.doJSON(t, http.MethodPost, "/api/v1/dev/reset?mode=demo", nil, nil)

	// Client attempts to spoof purchasedBatches, punchHistory, holdings, and add unauthorized company
	rec := env.doJSON(t, http.MethodPut, "/api/v1/state", map[string]any{
		"order":            []string{"midea", "cmb", "wuliangye", "moutai", "cypc"}, // unauthorized addition
		"holdings":         map[string]int64{"moutai": 999999},
		"purchasedBatches": 99,
		"punchHistory":     []any{},
		"signedChecks":     []string{"chk-1"},
		"vaultSpent":       1200,
	}, nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("PUT /api/v1/state failed: %d %s", rec.Code, rec.Body.String())
	}
	var st model.UserGroupState
	_ = json.Unmarshal(rec.Body.Bytes(), &st)
	if st.PurchasedBatches != 0 || len(st.PunchHistory) != 4 || len(st.Order) != 4 || st.Holdings["moutai"] != 900 {
		t.Fatalf("anti-tamper failed: batches=%d punches=%d order=%v moutai=%d", st.PurchasedBatches, len(st.PunchHistory), st.Order, st.Holdings["moutai"])
	}
	if len(st.SignedChecks) != 1 || st.SignedChecks[0] != "chk-1" || st.VaultSpent != 1200 {
		t.Fatalf("expected allowed preference fields to sync, got checks=%v vaultSpent=%d", st.SignedChecks, st.VaultSpent)
	}

	// Valid reordering of existing 4 companies IS allowed
	rec = env.doJSON(t, http.MethodPut, "/api/v1/state", map[string]any{
		"order": []string{"midea", "cmb", "wuliangye", "moutai"},
	}, nil)
	_ = json.Unmarshal(rec.Body.Bytes(), &st)
	if st.Order[0] != "midea" || st.Order[3] != "moutai" {
		t.Fatalf("expected valid reorder to persist, got %v", st.Order)
	}
}

func TestConcurrentPunchRaceSafety(t *testing.T) {
	env := newTestEnv(t, true)
	env.doJSON(t, http.MethodPost, "/api/v1/dev/reset?mode=empty", nil, nil)

	const goroutines = 10
	var wg sync.WaitGroup
	var mu sync.Mutex
	okCount := 0
	payReqCount := 0

	for i := 1; i <= goroutines; i++ {
		wg.Add(1)
		go func(idx int) {
			defer wg.Done()
			rec := env.doJSON(t, http.MethodPost, "/api/v1/holdings/punch", map[string]any{
				"companyId": fmt.Sprintf("race_co_%02d", idx),
				"code":      fmt.Sprintf("6010%02d.SH", idx),
				"name":      fmt.Sprintf("并发实业%02d", idx),
				"shares":    100,
			}, nil)
			mu.Lock()
			defer mu.Unlock()
			switch rec.Code {
			case http.StatusOK:
				okCount++
			case http.StatusPaymentRequired:
				payReqCount++
			default:
				t.Errorf("unexpected status %d: %s", rec.Code, rec.Body.String())
			}
		}(i)
	}
	wg.Wait()

	if okCount != 4 || payReqCount != 6 {
		t.Fatalf("expected 4 OK and 6 PaymentRequired under concurrency, got ok=%d payReq=%d", okCount, payReqCount)
	}

	boot := env.doJSON(t, http.MethodGet, "/api/v1/bootstrap", nil, nil)
	var st model.UserGroupState
	_ = json.Unmarshal(boot.Body.Bytes(), &st)
	if len(st.Order) != 4 || len(st.PunchHistory) != 4 || st.PunchCard.RemainingPunches != 0 {
		t.Fatalf("invariant violated after concurrent punches: order=%d history=%d punchCard=%+v", len(st.Order), len(st.PunchHistory), st.PunchCard)
	}
}
