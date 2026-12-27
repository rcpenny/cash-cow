package handler

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"math/big"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"cashcow-backend/internal/domain/summary"
	"cashcow-backend/internal/middleware"
	"cashcow-backend/internal/model"
	"cashcow-backend/internal/store"
)

func buildFullRouter(api *API) *http.ServeMux {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/v1/health", api.Health)
	mux.HandleFunc("GET /api/v1/companies", api.ListCompanies)
	mux.HandleFunc("GET /api/v1/bootstrap", api.Bootstrap)
	mux.HandleFunc("GET /api/v1/holdings/summary", api.GetHoldingsSummary)
	mux.HandleFunc("POST /api/v1/punches", api.PunchCompany)
	mux.HandleFunc("POST /api/v1/holdings/shares", api.UpdateShares)
	mux.HandleFunc("POST /api/v1/holdings/order", api.ReorderHoldings)
	mux.HandleFunc("POST /api/v1/orders/punch-pack", api.BuyPunchPack)
	mux.HandleFunc("POST /api/v1/feedbacks", api.CreateFeedback)
	mux.HandleFunc("GET /api/v1/feedbacks", api.ListMyFeedbacks)
	mux.HandleFunc("POST /api/v1/feedbacks/read", api.MarkFeedbacksRead)
	mux.HandleFunc("GET /api/v1/admin/feedbacks", api.AdminListFeedbacks)
	mux.HandleFunc("POST /api/v1/admin/feedbacks/reply", api.AdminReplyFeedback)
	mux.HandleFunc("GET /admin/feedbacks", api.AdminFeedbackPage)
	mux.HandleFunc("GET /api/v1/events", api.ListEvents)
	return mux
}

func doHTTP(t *testing.T, client *http.Client, method, url string, headers map[string]string, body any) (int, []byte) {
	t.Helper()
	var reader io.Reader
	if body != nil {
		var buf bytes.Buffer
		if err := json.NewEncoder(&buf).Encode(body); err != nil {
			t.Fatalf("encode request body: %v", err)
		}
		reader = &buf
	}
	req, err := http.NewRequest(method, url, reader)
	if err != nil {
		t.Fatalf("new request %s %s: %v", method, url, err)
	}
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	for k, v := range headers {
		req.Header.Set(k, v)
	}
	resp, err := client.Do(req)
	if err != nil {
		t.Fatalf("http %s %s: %v", method, url, err)
	}
	defer resp.Body.Close()
	raw, err := io.ReadAll(resp.Body)
	if err != nil {
		t.Fatalf("read response %s %s: %v", method, url, err)
	}
	return resp.StatusCode, raw
}

func mustRat(t *testing.T, s string) *big.Rat {
	t.Helper()
	r, ok := new(big.Rat).SetString(s)
	if !ok {
		t.Fatalf("invalid rational string %q", s)
	}
	return r
}

// TestE2EFullUserLifecycle verifies the complete non-tautological end-to-end
// contract over a real httptest.Server backed by an isolated t.TempDir() store.
func TestE2EFullUserLifecycle(t *testing.T) {
	st, err := store.NewLocalJSONStore(t.TempDir())
	if err != nil {
		t.Fatalf("init temp store: %v", err)
	}
	const adminToken = "e2e-admin-secret-2026"
	api := NewAPI(st)
	api.SetAdminToken(adminToken)
	api.now = func() time.Time {
		return time.Date(2026, 12, 27, 12, 0, 0, 0, time.UTC)
	}

	root := middleware.CORS(middleware.Auth(true, "e2e-default-user")(buildFullRouter(api)))
	srv := httptest.NewServer(root)
	defer srv.Close()

	client := srv.Client()
	userHeaders := map[string]string{"X-Dev-OpenID": "e2e-journey-user"}
	adminHeaders := map[string]string{"X-Admin-Token": adminToken}

	// 1. Health check (verifies dynamic store mode)
	code, raw := doHTTP(t, client, http.MethodGet, srv.URL+"/api/v1/health", nil, nil)
	if code != http.StatusOK || !strings.Contains(string(raw), `"status":"ok"`) || !strings.Contains(string(raw), `"mode":"local-json"`) {
		t.Fatalf("health check failed: code=%d body=%s", code, string(raw))
	}

	// 1b. Share upper bound check: 10,000,000 allowed; 10,000,001 rejected with 400
	code, raw = doHTTP(t, client, http.MethodPost, srv.URL+"/api/v1/holdings/shares", userHeaders, map[string]any{
		"companyId": "moutai",
		"shares":    MaxHoldingShares + 1,
	})
	if code != http.StatusBadRequest {
		t.Fatalf("expected 400 for shares > MaxHoldingShares (%d), got %d: %s", MaxHoldingShares+1, code, string(raw))
	}
	code, raw = doHTTP(t, client, http.MethodPost, srv.URL+"/api/v1/holdings/shares", userHeaders, map[string]any{
		"companyId": "moutai",
		"shares":    MaxHoldingShares,
	})
	if code != http.StatusOK {
		t.Fatalf("expected 200 for shares == MaxHoldingShares (%d), got %d: %s", MaxHoldingShares, code, string(raw))
	}
	// Restore moutai to default 900 before continuing lifecycle checks
	code, raw = doHTTP(t, client, http.MethodPost, srv.URL+"/api/v1/holdings/shares", userHeaders, map[string]any{
		"companyId": "moutai",
		"shares":    900,
	})
	if code != http.StatusOK {
		t.Fatalf("restore moutai shares failed: %d %s", code, string(raw))
	}

	// 2. Bootstrap fresh user (4 demo holdings, 4 punches, 8 capacity)
	code, raw = doHTTP(t, client, http.MethodGet, srv.URL+"/api/v1/bootstrap", userHeaders, nil)
	if code != http.StatusOK {
		t.Fatalf("bootstrap failed: code=%d body=%s", code, string(raw))
	}
	var boot model.UserState
	if err := json.Unmarshal(raw, &boot); err != nil {
		t.Fatalf("decode bootstrap: %v", err)
	}
	if boot.OpenID != "e2e-journey-user" || boot.PunchCapacity != 8 || len(boot.PunchHistory) != 4 || len(boot.Holdings) != 4 {
		t.Fatalf("unexpected initial bootstrap state: %+v", boot)
	}

	// 3. Search companies by full code (600519) and partial suffix (519)
	for _, q := range []string{"600519", "519"} {
		code, raw = doHTTP(t, client, http.MethodGet, srv.URL+"/api/v1/companies?q="+q, userHeaders, nil)
		if code != http.StatusOK {
			t.Fatalf("companies?q=%s failed: code=%d body=%s", q, code, string(raw))
		}
		var searchResp struct {
			Companies []model.Company `json:"companies"`
			Total     int             `json:"total"`
		}
		if err := json.Unmarshal(raw, &searchResp); err != nil {
			t.Fatalf("decode companies?q=%s: %v", q, err)
		}
		if searchResp.Total != 1 || len(searchResp.Companies) != 1 || searchResp.Companies[0].ID != "moutai" {
			t.Fatalf("companies?q=%s expected exact moutai match, got total=%d list=%+v", q, searchResp.Total, searchResp.Companies)
		}
	}

	// 4. Punch cypc (5/8) and verify unpunched company rejects shares update
	code, _ = doHTTP(t, client, http.MethodPost, srv.URL+"/api/v1/holdings/shares", userHeaders, map[string]any{
		"companyId": "cypc",
		"shares":    2000,
	})
	if code != http.StatusForbidden {
		t.Fatalf("expected 403 for updating unpunched cypc, got %d", code)
	}

	code, raw = doHTTP(t, client, http.MethodPost, srv.URL+"/api/v1/punches", userHeaders, map[string]any{
		"companyId": "cypc",
		"reason":    "三峡永续水电现金流",
	})
	if code != http.StatusOK {
		t.Fatalf("punch cypc failed: code=%d body=%s", code, string(raw))
	}
	var afterPunch model.UserState
	_ = json.Unmarshal(raw, &afterPunch)
	if len(afterPunch.PunchHistory) != 5 {
		t.Fatalf("expected 5 punches after cypc, got %d", len(afterPunch.PunchHistory))
	}

	// 5. Update shares: cypc -> 2000, moutai -> 1000
	code, raw = doHTTP(t, client, http.MethodPost, srv.URL+"/api/v1/holdings/shares", userHeaders, map[string]any{
		"companyId": "cypc",
		"shares":    2000,
	})
	if code != http.StatusOK {
		t.Fatalf("set cypc shares failed: code=%d body=%s", code, string(raw))
	}
	code, raw = doHTTP(t, client, http.MethodPost, srv.URL+"/api/v1/holdings/shares", userHeaders, map[string]any{
		"companyId": "moutai",
		"shares":    1000,
	})
	if code != http.StatusOK {
		t.Fatalf("set moutai shares failed: code=%d body=%s", code, string(raw))
	}

	// 6. Summary math accuracy (independently computed via big.Rat from model.CompanyByID)
	code, raw = doHTTP(t, client, http.MethodGet, srv.URL+"/api/v1/holdings/summary", userHeaders, nil)
	if code != http.StatusOK {
		t.Fatalf("holdings summary failed: code=%d body=%s", code, string(raw))
	}
	var sumResp summary.HoldingGroupSummaryResponse
	if err := json.Unmarshal(raw, &sumResp); err != nil {
		t.Fatalf("decode summary: %v", err)
	}
	expectedShares := map[string]uint64{
		"moutai":    1000,
		"wuliangye": 4800,
		"cmb":       15000,
		"midea":     3000,
		"cypc":      2000,
	}
	if sumResp.CompanyCount != len(expectedShares) || len(sumResp.Holdings) != len(expectedShares) {
		t.Fatalf("expected %d active companies in summary, got count=%d len=%d", len(expectedShares), sumResp.CompanyCount, len(sumResp.Holdings))
	}

	expTotalRev := new(big.Rat)
	expNonFinRev := new(big.Rat)
	expTotalGP := new(big.Rat)
	expTotalNet := new(big.Rat)
	expTotalOE := new(big.Rat)
	expTotalDiv := new(big.Rat)

	holdingByID := make(map[string]summary.HoldingItem, len(sumResp.Holdings))
	for _, h := range sumResp.Holdings {
		holdingByID[h.CompanyID] = h
	}

	for id, sh := range expectedShares {
		comp := model.CompanyByID[id]
		ratio := new(big.Rat).SetFrac(new(big.Int).SetUint64(sh), new(big.Int).SetUint64(comp.TotalShares))
		rev := new(big.Rat).Mul(mustRat(t, comp.TTMRevenue), ratio)
		net := new(big.Rat).Mul(mustRat(t, comp.TTMNetProfit), ratio)
		oe := new(big.Rat).Mul(mustRat(t, comp.TTMOwnerEarnings), ratio)
		div := new(big.Rat).Mul(mustRat(t, comp.TTMDividend), ratio)

		expTotalRev.Add(expTotalRev, rev)
		expTotalNet.Add(expTotalNet, net)
		expTotalOE.Add(expTotalOE, oe)
		expTotalDiv.Add(expTotalDiv, div)
		if comp.TTMGrossMargin != nil {
			gm := mustRat(t, *comp.TTMGrossMargin)
			expTotalGP.Add(expTotalGP, new(big.Rat).Mul(rev, gm))
			expNonFinRev.Add(expNonFinRev, rev)
		}

		got, ok := holdingByID[id]
		if !ok {
			t.Fatalf("holding %q missing from summary response", id)
		}
		if got.Shares != sh ||
			got.RevenueCNY != rev.FloatString(2) ||
			got.NetProfitCNY != net.FloatString(2) ||
			got.OwnerEarningsCNY != oe.FloatString(2) ||
			got.DividendCNY != div.FloatString(2) {
			t.Fatalf("holding %q math mismatch: got=(rev=%s net=%s oe=%s div=%s) want=(rev=%s net=%s oe=%s div=%s)",
				id, got.RevenueCNY, got.NetProfitCNY, got.OwnerEarningsCNY, got.DividendCNY,
				rev.FloatString(2), net.FloatString(2), oe.FloatString(2), div.FloatString(2))
		}
	}

	hundred := big.NewRat(100, 1)
	expMonthlyDiv := new(big.Rat).Quo(expTotalDiv, big.NewRat(12, 1))
	expGM := new(big.Rat).Mul(new(big.Rat).Quo(expTotalGP, expNonFinRev), hundred)
	expNM := new(big.Rat).Mul(new(big.Rat).Quo(expTotalNet, expTotalRev), hundred)
	expPR := new(big.Rat).Mul(new(big.Rat).Quo(expTotalDiv, expTotalNet), hundred)

	if sumResp.Summary.TotalRevenueCNY != expTotalRev.FloatString(2) ||
		sumResp.Summary.TotalGrossProfitCNY != expTotalGP.FloatString(2) ||
		sumResp.Summary.TotalNetProfitCNY != expTotalNet.FloatString(2) ||
		sumResp.Summary.TotalOwnerEarningsCNY != expTotalOE.FloatString(2) ||
		sumResp.Summary.TotalDividendCNY != expTotalDiv.FloatString(2) ||
		sumResp.Summary.MonthlyDividendCNY != expMonthlyDiv.FloatString(2) {
		t.Fatalf("group totals mismatch: got=%+v", sumResp.Summary)
	}
	if sumResp.Summary.GrossMarginPct == nil || *sumResp.Summary.GrossMarginPct != expGM.FloatString(2) {
		t.Fatalf("grossMarginPct mismatch: got=%v want=%s", sumResp.Summary.GrossMarginPct, expGM.FloatString(2))
	}
	if sumResp.Summary.NetMarginPct == nil || *sumResp.Summary.NetMarginPct != expNM.FloatString(2) {
		t.Fatalf("netMarginPct mismatch: got=%v want=%s", sumResp.Summary.NetMarginPct, expNM.FloatString(2))
	}
	if sumResp.Summary.PayoutRatioPct == nil || *sumResp.Summary.PayoutRatioPct != expPR.FloatString(2) {
		t.Fatalf("payoutRatioPct mismatch: got=%v want=%s", sumResp.Summary.PayoutRatioPct, expPR.FloatString(2))
	}

	// 7. Reorder active holdings and confirm persistence across bootstrap
	desiredOrder := []string{"cypc", "moutai", "midea", "cmb", "wuliangye"}
	code, raw = doHTTP(t, client, http.MethodPost, srv.URL+"/api/v1/holdings/order", userHeaders, map[string]any{
		"order": desiredOrder,
	})
	if code != http.StatusOK {
		t.Fatalf("reorder failed: code=%d body=%s", code, string(raw))
	}
	code, raw = doHTTP(t, client, http.MethodGet, srv.URL+"/api/v1/bootstrap", userHeaders, nil)
	var afterOrder model.UserState
	_ = json.Unmarshal(raw, &afterOrder)
	if strings.Join(afterOrder.Order, ",") != strings.Join(desiredOrder, ",") {
		t.Fatalf("persisted order mismatch: got=%v want=%v", afterOrder.Order, desiredOrder)
	}

	// 8. Clear cypc to 0 shares -> stays in holdings as 0, removed from order & summary, punch stays 5 (active=false)
	code, raw = doHTTP(t, client, http.MethodPost, srv.URL+"/api/v1/holdings/shares", userHeaders, map[string]any{
		"companyId": "cypc",
		"shares":    0,
	})
	if code != http.StatusOK {
		t.Fatalf("clear cypc failed: code=%d body=%s", code, string(raw))
	}
	var afterClear model.UserState
	_ = json.Unmarshal(raw, &afterClear)
	if len(afterClear.PunchHistory) != 5 || len(afterClear.Order) != 4 || afterClear.Holdings["cypc"] != 0 {
		t.Fatalf("unexpected state after clearing cypc: punches=%d order=%v shares=%d", len(afterClear.PunchHistory), afterClear.Order, afterClear.Holdings["cypc"])
	}
	for _, rec := range afterClear.PunchHistory {
		if rec.CompanyID == "cypc" && rec.Active {
			t.Fatalf("expected cypc punch record to be active=false after clear")
		}
	}
	code, raw = doHTTP(t, client, http.MethodGet, srv.URL+"/api/v1/holdings/summary", userHeaders, nil)
	var sumAfterClear summary.HoldingGroupSummaryResponse
	_ = json.Unmarshal(raw, &sumAfterClear)
	if sumAfterClear.CompanyCount != 4 {
		t.Fatalf("expected summary companyCount=4 after clearing cypc, got %d", sumAfterClear.CompanyCount)
	}

	// 9. Buyback cypc without consuming a new punch hole
	code, raw = doHTTP(t, client, http.MethodPost, srv.URL+"/api/v1/holdings/shares", userHeaders, map[string]any{
		"companyId": "cypc",
		"shares":    1500,
	})
	if code != http.StatusOK {
		t.Fatalf("buyback cypc failed: code=%d body=%s", code, string(raw))
	}
	var afterBuyback model.UserState
	_ = json.Unmarshal(raw, &afterBuyback)
	if len(afterBuyback.PunchHistory) != 5 || len(afterBuyback.Order) != 5 || afterBuyback.Holdings["cypc"] != 1500 {
		t.Fatalf("buyback should not consume a new hole: punches=%d order=%v shares=%d", len(afterBuyback.PunchHistory), afterBuyback.Order, afterBuyback.Holdings["cypc"])
	}
	for _, rec := range afterBuyback.PunchHistory {
		if rec.CompanyID == "cypc" && !rec.Active {
			t.Fatalf("expected cypc punch record to flip back to active=true after buyback")
		}
	}

	// 10. Punch-pack expansion and 20-hole hard cap
	allCompanies := model.DefaultCompanies()
	punched := map[string]bool{}
	for _, p := range afterBuyback.PunchHistory {
		punched[p.CompanyID] = true
	}
	unpunched := make([]string, 0, len(allCompanies))
	for _, c := range allCompanies {
		if !punched[c.ID] {
			unpunched = append(unpunched, c.ID)
		}
	}
	// Fill remaining 3 slots of capacity 8 -> 6th, 7th, 8th succeed
	for i := 0; i < 3; i++ {
		code, raw = doHTTP(t, client, http.MethodPost, srv.URL+"/api/v1/punches", userHeaders, map[string]any{
			"companyId": unpunched[i],
		})
		if code != http.StatusOK {
			t.Fatalf("punch %s (#%d) failed: code=%d body=%s", unpunched[i], i+6, code, string(raw))
		}
	}
	// 9th punch exceeds capacity 8 -> 402 Payment Required
	code, _ = doHTTP(t, client, http.MethodPost, srv.URL+"/api/v1/punches", userHeaders, map[string]any{
		"companyId": unpunched[3],
	})
	if code != http.StatusPaymentRequired {
		t.Fatalf("expected 402 when capacity 8 is full, got %d", code)
	}
	// Expand capacity to 20 (+4 x 3 batches)
	code, raw = doHTTP(t, client, http.MethodPost, srv.URL+"/api/v1/orders/punch-pack", userHeaders, map[string]any{
		"batches": 3,
		"mockPay": true,
	})
	if code != http.StatusOK {
		t.Fatalf("punch-pack expansion failed: code=%d body=%s", code, string(raw))
	}
	var expanded model.UserState
	_ = json.Unmarshal(raw, &expanded)
	if expanded.PunchCapacity != 20 {
		t.Fatalf("expected punchCapacity=20, got %d", expanded.PunchCapacity)
	}
	// Extra pack at 20 returns 409
	code, _ = doHTTP(t, client, http.MethodPost, srv.URL+"/api/v1/orders/punch-pack", userHeaders, map[string]any{
		"batches": 1,
		"mockPay": true,
	})
	if code != http.StatusConflict {
		t.Fatalf("expected 409 for pack beyond 20-hole cap, got %d", code)
	}
	// Fill holes 9..20 (12 more companies)
	for i := 3; i < 15; i++ {
		code, raw = doHTTP(t, client, http.MethodPost, srv.URL+"/api/v1/punches", userHeaders, map[string]any{
			"companyId": unpunched[i],
		})
		if code != http.StatusOK {
			t.Fatalf("punch %s (#%d) failed: code=%d body=%s", unpunched[i], i+6, code, string(raw))
		}
	}
	// 21st company hits the 20-hole hard cap -> 409 Conflict
	code, raw = doHTTP(t, client, http.MethodPost, srv.URL+"/api/v1/punches", userHeaders, map[string]any{
		"companyId": unpunched[15],
	})
	if code != http.StatusConflict {
		t.Fatalf("expected 409 at 20-hole hard cap for 21st company %s, got %d: %s", unpunched[15], code, string(raw))
	}

	// 11. Feedback + 429 daily limit + admin reply + mark read
	code, raw = doHTTP(t, client, http.MethodPost, srv.URL+"/api/v1/feedbacks", userHeaders, map[string]any{
		"category": "wishlist",
		"content":  "希望补充更多高股息水电与铁路现金牛",
	})
	if code != http.StatusCreated {
		t.Fatalf("create feedback failed: code=%d body=%s", code, string(raw))
	}
	var createdFB model.UserFeedback
	_ = json.Unmarshal(raw, &createdFB)

	// Same-day second feedback -> 429
	code, _ = doHTTP(t, client, http.MethodPost, srv.URL+"/api/v1/feedbacks", userHeaders, map[string]any{
		"category": "suggestion",
		"content":  "今天第二条反馈",
	})
	if code != http.StatusTooManyRequests {
		t.Fatalf("expected 429 on second daily feedback, got %d", code)
	}

	// Admin reply -> user sees unreadReplyCount=1 -> mark read -> unreadReplyCount=0
	code, _ = doHTTP(t, client, http.MethodPost, srv.URL+"/api/v1/admin/feedbacks/reply", nil, map[string]any{
		"id":           createdFB.ID,
		"replyContent": "未授权回复",
		"status":       "accepted",
	})
	if code != http.StatusForbidden {
		t.Fatalf("expected 403 for admin reply without token, got %d", code)
	}

	code, raw = doHTTP(t, client, http.MethodPost, srv.URL+"/api/v1/admin/feedbacks/reply", adminHeaders, map[string]any{
		"id":           createdFB.ID,
		"replyContent": "已记录，下一批纳入研究池！",
		"status":       "accepted",
	})
	if code != http.StatusOK {
		t.Fatalf("admin reply failed: code=%d body=%s", code, string(raw))
	}

	code, raw = doHTTP(t, client, http.MethodGet, srv.URL+"/api/v1/feedbacks", userHeaders, nil)
	if code != http.StatusOK {
		t.Fatalf("list my feedbacks failed: code=%d body=%s", code, string(raw))
	}
	var inbox struct {
		Feedbacks        []model.UserFeedback `json:"feedbacks"`
		UnreadReplyCount int                  `json:"unreadReplyCount"`
	}
	_ = json.Unmarshal(raw, &inbox)
	if inbox.UnreadReplyCount != 1 || len(inbox.Feedbacks) != 1 || inbox.Feedbacks[0].Status != "accepted" {
		t.Fatalf("unexpected feedback inbox before read: %+v", inbox)
	}

	code, raw = doHTTP(t, client, http.MethodPost, srv.URL+"/api/v1/feedbacks/read", userHeaders, nil)
	if code != http.StatusOK || !strings.Contains(string(raw), `"unreadReplyCount":0`) {
		t.Fatalf("mark feedbacks read failed: code=%d body=%s", code, string(raw))
	}

	// 12. Events 14-day window, ?days=30 cap, personalized dividend math, and raw share count formatting
	code, raw = doHTTP(t, client, http.MethodGet, srv.URL+"/api/v1/events", userHeaders, nil)
	if code != http.StatusOK {
		t.Fatalf("get events failed: code=%d body=%s", code, string(raw))
	}
	var evResp struct {
		Events     []model.EventFeedItem `json:"events"`
		Total      int                   `json:"total"`
		WindowDays int                   `json:"windowDays"`
	}
	_ = json.Unmarshal(raw, &evResp)
	if evResp.WindowDays != 14 || evResp.Total != 3 {
		t.Fatalf("expected 14-day window with 3 events, got windowDays=%d total=%d", evResp.WindowDays, evResp.Total)
	}
	// Moutai has 1000 shares * 25.60 = 25600.00 CNY; share count must NOT have commas ("1000 股", not "1,000 股")
	foundMoutaiDiv := false
	for _, ev := range evResp.Events {
		if ev.CompanyID == "moutai" && ev.Category == model.EventCategoryCapital {
			foundMoutaiDiv = true
			if ev.UserDividendCny != "25600.00" {
				t.Fatalf("expected moutai dividend 25600.00 for 1000 shares, got %q", ev.UserDividendCny)
			}
			if !strings.Contains(ev.UserImpactText, "1000 股") || strings.Contains(ev.UserImpactText, "1,000 股") {
				t.Fatalf("share count in impact text must not contain commas, got %q", ev.UserImpactText)
			}
		}
	}
	if !foundMoutaiDiv {
		t.Fatalf("expected moutai capital dividend event in 14-day feed")
	}

	// ?days=30 must be capped to 14; ?days=0 must return 400
	code, raw = doHTTP(t, client, http.MethodGet, srv.URL+"/api/v1/events?days=30", userHeaders, nil)
	if code != http.StatusOK {
		t.Fatalf("events?days=30 failed: %d", code)
	}
	evResp.Events = nil
	_ = json.Unmarshal(raw, &evResp)
	if evResp.WindowDays != 14 || evResp.Total != 3 {
		t.Fatalf("expected days=30 capped to 14, got windowDays=%d total=%d", evResp.WindowDays, evResp.Total)
	}
	code, _ = doHTTP(t, client, http.MethodGet, srv.URL+"/api/v1/events?days=0", userHeaders, nil)
	if code != http.StatusBadRequest {
		t.Fatalf("expected 400 for events?days=0, got %d", code)
	}
}

// TestE2EProdAuthRejectsDevOpenID proves that when allowDev=false (production),
// X-Dev-OpenID is strictly rejected with 401 across all user endpoints while
// X-WX-OPENID and public/admin endpoints behave per contract.
func TestE2EProdAuthRejectsDevOpenID(t *testing.T) {
	st, err := store.NewLocalJSONStore(t.TempDir())
	if err != nil {
		t.Fatalf("init temp store: %v", err)
	}
	const adminToken = "prod-admin-token"
	api := NewAPI(st)
	api.SetAdminToken(adminToken)

	root := middleware.CORS(middleware.Auth(false, "dev-openid-local")(buildFullRouter(api)))
	srv := httptest.NewServer(root)
	defer srv.Close()

	client := srv.Client()
	spoofHeaders := map[string]string{"X-Dev-OpenID": "attacker-spoofed"}

	protectedEndpoints := []struct {
		method string
		path   string
		body   any
	}{
		{http.MethodGet, "/api/v1/bootstrap", nil},
		{http.MethodGet, "/api/v1/holdings/summary", nil},
		{http.MethodGet, "/api/v1/events", nil},
		{http.MethodGet, "/api/v1/feedbacks", nil},
		{http.MethodPost, "/api/v1/punches", map[string]any{"companyId": "cypc"}},
	}
	for _, ep := range protectedEndpoints {
		code, raw := doHTTP(t, client, ep.method, srv.URL+ep.path, spoofHeaders, ep.body)
		if code != http.StatusUnauthorized {
			t.Fatalf("prod mode %s %s with X-Dev-OpenID expected 401, got %d: %s", ep.method, ep.path, code, string(raw))
		}
	}

	// Genuine X-WX-OPENID succeeds and binds to the real WeChat openID
	code, raw := doHTTP(t, client, http.MethodGet, srv.URL+"/api/v1/bootstrap", map[string]string{
		"X-WX-OPENID": "wx-prod-user-001",
	}, nil)
	if code != http.StatusOK {
		t.Fatalf("prod mode with X-WX-OPENID expected 200, got %d: %s", code, string(raw))
	}
	var stResp model.UserState
	_ = json.Unmarshal(raw, &stResp)
	if stResp.OpenID != "wx-prod-user-001" {
		t.Fatalf("expected openId=wx-prod-user-001, got %q", stResp.OpenID)
	}

	// Public health check still works without X-WX-OPENID
	code, _ = doHTTP(t, client, http.MethodGet, srv.URL+"/api/v1/health", nil, nil)
	if code != http.StatusOK {
		t.Fatalf("expected public /api/v1/health 200 in prod mode, got %d", code)
	}

	// Admin API authenticates via X-Admin-Token independently of X-WX-OPENID
	code, _ = doHTTP(t, client, http.MethodGet, srv.URL+"/api/v1/admin/feedbacks", nil, nil)
	if code != http.StatusForbidden {
		t.Fatalf("expected 403 for admin feedbacks without token, got %d", code)
	}
	code, _ = doHTTP(t, client, http.MethodGet, srv.URL+"/api/v1/admin/feedbacks", map[string]string{
		"X-Admin-Token": adminToken,
	}, nil)
	if code != http.StatusOK {
		t.Fatalf("expected 200 for admin feedbacks with valid token, got %d", code)
	}
}

// Keep fmt imported check satisfied if future diagnostics use it
var _ = fmt.Sprintf
