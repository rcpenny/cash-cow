package handler

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"cashcow-backend/internal/domain/consts"
	"cashcow-backend/internal/domain/summary"
	"cashcow-backend/internal/jobs"
	"cashcow-backend/internal/middleware"
	"cashcow-backend/internal/model"
	"cashcow-backend/internal/store"
)

func setupTestServer(t *testing.T) http.Handler {
	t.Helper()
	st, err := store.NewLocalJSONStore(t.TempDir())
	if err != nil {
		t.Fatalf("init store: %v", err)
	}
	api := NewAPI(st)
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/v1/companies", api.ListCompanies)
	mux.HandleFunc("GET /api/v1/bootstrap", api.Bootstrap)
	mux.HandleFunc("GET /api/v1/holdings/summary", api.GetHoldingsSummary)
	mux.HandleFunc("POST /api/v1/punches", api.PunchCompany)
	mux.HandleFunc("POST /api/v1/holdings/shares", api.UpdateShares)
	mux.HandleFunc("POST /api/v1/holdings/order", api.ReorderHoldings)
	mux.HandleFunc("POST /api/v1/orders/punch-pack", api.BuyPunchPack)
	mux.HandleFunc("POST /api/v1/feedbacks", api.CreateFeedback)
	return middleware.Auth(true, "test-openid")(mux)
}

func doStateReq(t *testing.T, h http.Handler, method, path string, body any) (*httptest.ResponseRecorder, *model.UserState) {
	t.Helper()
	var buf bytes.Buffer
	if body != nil {
		if err := json.NewEncoder(&buf).Encode(body); err != nil {
			t.Fatalf("encode body: %v", err)
		}
	}
	req := httptest.NewRequest(method, path, &buf)
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)

	if rec.Code >= 200 && rec.Code < 300 {
		var st model.UserState
		if err := json.NewDecoder(rec.Body).Decode(&st); err != nil {
			t.Fatalf("decode state: %v", err)
		}
		return rec, &st
	}
	return rec, nil
}

func TestCompaniesCatalog(t *testing.T) {
	h := setupTestServer(t)
	req := httptest.NewRequest(http.MethodGet, "/api/v1/companies", nil)
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rec.Code)
	}
	var resp struct {
		Companies []model.Company `json:"companies"`
		Total     int             `json:"total"`
		FXRates   []model.FXRate  `json:"fxRates"`
	}
	if err := json.NewDecoder(rec.Body).Decode(&resp); err != nil {
		t.Fatalf("decode companies: %v", err)
	}
	if len(resp.Companies) != 21 || resp.Total != 21 || len(resp.FXRates) != 1 {
		t.Fatalf("unexpected catalog size: companies=%d total=%d fxRates=%d", len(resp.Companies), resp.Total, len(resp.FXRates))
	}
}

func TestCompaniesSearchAndFilter(t *testing.T) {
	h := setupTestServer(t)

	get := func(path string) (int, []model.Company, int) {
		req := httptest.NewRequest(http.MethodGet, path, nil)
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, req)
		if rec.Code != http.StatusOK {
			return rec.Code, nil, 0
		}
		var resp struct {
			Companies []model.Company `json:"companies"`
			Total     int             `json:"total"`
		}
		if err := json.NewDecoder(rec.Body).Decode(&resp); err != nil {
			t.Fatalf("decode %s: %v", path, err)
		}
		return rec.Code, resp.Companies, resp.Total
	}

	// 1. Search by stock code
	if code, list, total := get("/api/v1/companies?q=600519"); code != 200 || total != 1 || len(list) != 1 || list[0].ID != "moutai" {
		t.Fatalf("q=600519 failed: code=%d total=%d list=%v", code, total, list)
	}

	// 2. Case-insensitive search by A-share ticker / name
	if code, list, total := get("/api/v1/companies?q=格力"); code != 200 || total != 1 || len(list) != 1 || list[0].ID != "gree" {
		t.Fatalf("q=格力 failed: code=%d total=%d list=%v", code, total, list)
	}

	// 3. Filter by SectorConsumer (消费: 3 A-share companies)
	if code, list, total := get(fmt.Sprintf("/api/v1/companies?sector=%d", consts.SectorConsumer)); code != 200 || total != 3 || len(list) != 3 {
		t.Fatalf("sector=%d failed: code=%d total=%d len=%d", consts.SectorConsumer, code, total, len(list))
	}

	// 4. Limit truncates returned slice while preserving total (21 A-share companies)
	if code, list, total := get("/api/v1/companies?limit=2"); code != 200 || total != 21 || len(list) != 2 {
		t.Fatalf("limit=2 failed: code=%d total=%d len=%d", code, total, len(list))
	}

	// 5. No matches returns empty slice with total=0
	if code, list, total := get("/api/v1/companies?q=nonexistent_xyz"); code != 200 || total != 0 || len(list) != 0 {
		t.Fatalf("no-match failed: code=%d total=%d len=%d", code, total, len(list))
	}

	// 6. Invalid sector / limit returns 400
	if code, _, _ := get("/api/v1/companies?sector=abc"); code != http.StatusBadRequest {
		t.Fatalf("expected 400 for invalid sector, got %d", code)
	}
	if code, _, _ := get("/api/v1/companies?limit=0"); code != http.StatusBadRequest {
		t.Fatalf("expected 400 for limit=0, got %d", code)
	}
}

func TestPunchCardLifecycle(t *testing.T) {
	h := setupTestServer(t)

	// 1. Default bootstrap returns 4 demo A-share holdings + 4 punches + capacity 8
	rec, st := doStateReq(t, h, http.MethodGet, "/api/v1/bootstrap", nil)
	if rec.Code != http.StatusOK || len(st.Holdings) != 4 || len(st.PunchHistory) != 4 || st.PunchCapacity != 8 {
		t.Fatalf("bootstrap failed: code=%d cap=%d punches=%d holdings=%v", rec.Code, st.PunchCapacity, len(st.PunchHistory), st.Holdings)
	}

	// 2. Adjusting shares for an unpunched company returns 403
	rec, _ = doStateReq(t, h, http.MethodPost, "/api/v1/holdings/shares", map[string]any{
		"companyId": "cypc",
		"shares":    1000,
	})
	if rec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for unpunched company, got %d", rec.Code)
	}

	// 3. Punching with >140 rune reason returns 400
	rec, _ = doStateReq(t, h, http.MethodPost, "/api/v1/punches", map[string]any{
		"companyId": "cypc",
		"reason":    strings.Repeat("水", 141),
	})
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for >140 rune reason, got %d", rec.Code)
	}

	// 4. Punch cypc succeeds (5/8) without setting shares yet
	rec, st = doStateReq(t, h, http.MethodPost, "/api/v1/punches", map[string]any{
		"companyId": "cypc",
		"reason":    "永续水电现金流",
	})
	if rec.Code != http.StatusOK || len(st.PunchHistory) != 5 || st.Holdings["cypc"] != 0 {
		t.Fatalf("punch cypc failed: code=%d punches=%d shares=%d", rec.Code, len(st.PunchHistory), st.Holdings["cypc"])
	}

	// 5. Duplicate punch for cypc returns 409
	rec, _ = doStateReq(t, h, http.MethodPost, "/api/v1/punches", map[string]any{
		"companyId": "cypc",
	})
	if rec.Code != http.StatusConflict {
		t.Fatalf("expected 409 for duplicate punch, got %d", rec.Code)
	}

	// 6. Set shares = 1000 -> clear to 0 -> buy back 500 without consuming new punches
	rec, st = doStateReq(t, h, http.MethodPost, "/api/v1/holdings/shares", map[string]any{
		"companyId": "cypc",
		"shares":    1000,
	})
	if rec.Code != http.StatusOK || st.Holdings["cypc"] != 1000 || len(st.Order) != 5 {
		t.Fatalf("set shares failed: code=%d shares=%d order=%v", rec.Code, st.Holdings["cypc"], st.Order)
	}
	rec, st = doStateReq(t, h, http.MethodPost, "/api/v1/holdings/shares", map[string]any{
		"companyId": "cypc",
		"shares":    0,
	})
	if rec.Code != http.StatusOK || st.Holdings["cypc"] != 0 || len(st.Order) != 4 || len(st.PunchHistory) != 5 {
		t.Fatalf("clear to 0 shares failed: code=%d order=%v punches=%d", rec.Code, st.Order, len(st.PunchHistory))
	}
	if _, exists := st.Holdings["cypc"]; !exists {
		t.Fatalf("expected cypc row to remain with shares=0 in holdings map")
	}
	rec, st = doStateReq(t, h, http.MethodPost, "/api/v1/holdings/shares", map[string]any{
		"companyId": "cypc",
		"shares":    500,
	})
	if rec.Code != http.StatusOK || st.Holdings["cypc"] != 500 || len(st.Order) != 5 || len(st.PunchHistory) != 5 {
		t.Fatalf("buyback shares failed: code=%d order=%v punches=%d", rec.Code, st.Order, len(st.PunchHistory))
	}

	// 7. Reorder active holdings validates exact active set
	rec, _ = doStateReq(t, h, http.MethodPost, "/api/v1/holdings/order", map[string]any{
		"order": []string{"moutai", "cmb"},
	})
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for partial order, got %d", rec.Code)
	}
	newOrder := []string{"cypc", "midea", "cmb", "wuliangye", "moutai"}
	rec, st = doStateReq(t, h, http.MethodPost, "/api/v1/holdings/order", map[string]any{
		"order": newOrder,
	})
	if rec.Code != http.StatusOK || len(st.Order) != 5 || st.Order[0] != "cypc" {
		t.Fatalf("reorder failed: code=%d order=%v", rec.Code, st.Order)
	}

	// 8. Buy punch pack expands capacity (+4) and caps at 20
	rec, _ = doStateReq(t, h, http.MethodPost, "/api/v1/orders/punch-pack", map[string]any{
		"batches": 1,
		"mockPay": false,
	})
	if rec.Code != http.StatusNotImplemented {
		t.Fatalf("expected 501 when mockPay=false, got %d", rec.Code)
	}
	rec, st = doStateReq(t, h, http.MethodPost, "/api/v1/orders/punch-pack", map[string]any{
		"batches": 1,
		"mockPay": true,
	})
	if rec.Code != http.StatusOK || st.PunchCapacity != 12 {
		t.Fatalf("buy punch pack failed: code=%d cap=%d", rec.Code, st.PunchCapacity)
	}
	rec, st = doStateReq(t, h, http.MethodPost, "/api/v1/orders/punch-pack", map[string]any{
		"batches": 5,
		"mockPay": true,
	})
	if rec.Code != http.StatusOK || st.PunchCapacity != 20 {
		t.Fatalf("buy punch pack cap failed: code=%d cap=%d", rec.Code, st.PunchCapacity)
	}
	rec, _ = doStateReq(t, h, http.MethodPost, "/api/v1/orders/punch-pack", map[string]any{
		"batches": 1,
		"mockPay": true,
	})
	if rec.Code != http.StatusConflict {
		t.Fatalf("expected 409 when already at 20-slot cap, got %d", rec.Code)
	}
}

func TestPunchCapacity402(t *testing.T) {
	st, err := store.NewLocalJSONStore(t.TempDir())
	if err != nil {
		t.Fatalf("init store: %v", err)
	}
	// Seed a user at 4/4 capacity
	initState := &model.UserState{
		UserID:        1,
		OpenID:        "cap-user",
		PunchCapacity: 4,
		Order:         []string{"moutai", "wuliangye", "cmb", "midea"},
		Holdings:      map[string]uint64{"moutai": 100, "wuliangye": 100, "cmb": 100, "midea": 100},
		PunchHistory: []model.PunchRecord{
			{CompanyID: "moutai", Active: true},
			{CompanyID: "wuliangye", Active: true},
			{CompanyID: "cmb", Active: true},
			{CompanyID: "midea", Active: true},
		},
	}
	if err := st.Save("cap-user", initState); err != nil {
		t.Fatalf("save seed: %v", err)
	}

	api := NewAPI(st)
	mux := http.NewServeMux()
	mux.HandleFunc("POST /api/v1/punches", api.PunchCompany)
	mux.HandleFunc("POST /api/v1/orders/punch-pack", api.BuyPunchPack)
	h := middleware.Auth(true, "cap-user")(mux)

	// 5th punch returns 402
	rec, _ := doStateReq(t, h, http.MethodPost, "/api/v1/punches", map[string]any{"companyId": "gree"})
	if rec.Code != http.StatusPaymentRequired {
		t.Fatalf("expected 402 when punch capacity full, got %d", rec.Code)
	}

	// Buy 1 pack (+4 -> 8) then 5th punch succeeds
	rec, _ = doStateReq(t, h, http.MethodPost, "/api/v1/orders/punch-pack", map[string]any{"batches": 1, "mockPay": true})
	if rec.Code != http.StatusOK {
		t.Fatalf("buy pack failed: %d", rec.Code)
	}
	rec, state := doStateReq(t, h, http.MethodPost, "/api/v1/punches", map[string]any{"companyId": "gree"})
	if rec.Code != http.StatusOK || len(state.PunchHistory) != 5 {
		t.Fatalf("5th punch after pack failed: code=%d punches=%d", rec.Code, len(state.PunchHistory))
	}
}

func TestHoldingsSummaryEndpoint(t *testing.T) {
	h := setupTestServer(t)
	req := httptest.NewRequest(http.MethodGet, "/api/v1/holdings/summary", nil)
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d: %s", rec.Code, rec.Body.String())
	}
	var resp summary.HoldingGroupSummaryResponse
	if err := json.NewDecoder(rec.Body).Decode(&resp); err != nil {
		t.Fatalf("decode summary: %v", err)
	}
	if resp.BaseCurrency != "CNY" || resp.CompanyCount != 4 || resp.HoldingDays < 1 {
		t.Fatalf("unexpected summary header: %+v", resp)
	}
	if resp.Summary.GrossMarginPct == nil || resp.Summary.NetMarginPct == nil || resp.Summary.PayoutRatioPct == nil {
		t.Fatalf("expected non-nil ratios, got %+v", resp.Summary)
	}
}

func TestCreateFeedback(t *testing.T) {
	h := setupTestServer(t)

	post := func(body map[string]any) *httptest.ResponseRecorder {
		var buf bytes.Buffer
		_ = json.NewEncoder(&buf).Encode(body)
		req := httptest.NewRequest(http.MethodPost, "/api/v1/feedbacks", &buf)
		req.Header.Set("Content-Type", "application/json")
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, req)
		return rec
	}

	// 1. Invalid category -> 400
	if rec := post(map[string]any{"category": "invalid", "content": "hi"}); rec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for invalid category, got %d", rec.Code)
	}

	// 2. Empty content -> 400
	if rec := post(map[string]any{"category": "wishlist", "content": "   "}); rec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for empty content, got %d", rec.Code)
	}

	// 3. Content > 500 runes -> 400
	if rec := post(map[string]any{"category": "wishlist", "content": strings.Repeat("牛", 501)}); rec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for >500 rune content, got %d", rec.Code)
	}

	// 4. Valid submission -> 201
	rec := post(map[string]any{"category": "wishlist", "content": "  想收录格力电器 000651  "})
	if rec.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d: %s", rec.Code, rec.Body.String())
	}
	var fb model.UserFeedback
	if err := json.NewDecoder(rec.Body).Decode(&fb); err != nil {
		t.Fatalf("decode feedback: %v", err)
	}
	if fb.ID != 1 || fb.Category != "wishlist" || fb.Content != "想收录格力电器 000651" || fb.Status != "pending" || fb.FeedbackDate == "" {
		t.Fatalf("unexpected feedback payload: %+v", fb)
	}

	// 5. Same user on same calendar day -> 429
	if rec := post(map[string]any{"category": "suggestion", "content": "再提一条"}); rec.Code != http.StatusTooManyRequests {
		t.Fatalf("expected 429 on second daily submission, got %d", rec.Code)
	}
}

func TestListEvents(t *testing.T) {
	st, err := store.NewLocalJSONStore(t.TempDir())
	if err != nil {
		t.Fatalf("init store: %v", err)
	}
	api := NewAPI(st)
	api.now = func() time.Time {
		return time.Date(2026, 12, 27, 12, 0, 0, 0, time.UTC)
	}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/v1/events", api.ListEvents)
	mux.HandleFunc("POST /api/v1/holdings/shares", api.UpdateShares)
	h := middleware.Auth(true, "dev-events-user")(mux)

	getEvents := func(query string) *httptest.ResponseRecorder {
		req := httptest.NewRequest(http.MethodGet, "/api/v1/events"+query, nil)
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, req)
		return rec
	}

	// 1. Default 14-day window (2026-12-14 .. 2026-12-27): returns 3 recent events, excludes older ones
	rec := getEvents("")
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d: %s", rec.Code, rec.Body.String())
	}
	var resp struct {
		Events     []model.EventFeedItem `json:"events"`
		Total      int                   `json:"total"`
		WindowDays int                   `json:"windowDays"`
	}
	if err := json.NewDecoder(rec.Body).Decode(&resp); err != nil {
		t.Fatalf("decode events: %v", err)
	}
	if resp.WindowDays != 14 || resp.Total != 3 || len(resp.Events) != 3 {
		t.Fatalf("expected 3 events in 14-day window, got windowDays=%d total=%d len=%d", resp.WindowDays, resp.Total, len(resp.Events))
	}
	// Verify descending eventDate order & personalized impact text
	if resp.Events[0].EventDate != "2026-12-24" || resp.Events[0].CompanyID != "midea" {
		t.Fatalf("unexpected first event: %+v", resp.Events[0])
	}
	if resp.Events[1].CompanyID != "moutai" || resp.Events[1].UserDividendCny != "23040.00" {
		t.Fatalf("expected moutai dividend 23040.00 for 900 shares, got: %+v", resp.Events[1])
	}
	if !strings.Contains(resp.Events[1].UserImpactText, "¥23,040") {
		t.Fatalf("expected formatted yuan impact text, got: %q", resp.Events[1].UserImpactText)
	}

	// 2. ?days=30 is strictly capped at 14 days; ?days=7 narrows window to 1 event; ?days=0 -> 400
	rec = getEvents("?days=30")
	resp.Events = nil
	if err := json.NewDecoder(rec.Body).Decode(&resp); err != nil {
		t.Fatalf("decode days=30: %v", err)
	}
	if resp.WindowDays != 14 || resp.Total != 3 {
		t.Fatalf("expected days=30 capped to 14 (3 events), got windowDays=%d total=%d", resp.WindowDays, resp.Total)
	}

	rec = getEvents("?days=7")
	resp.Events = nil
	if err := json.NewDecoder(rec.Body).Decode(&resp); err != nil {
		t.Fatalf("decode days=7: %v", err)
	}
	if resp.WindowDays != 7 || resp.Total != 1 || resp.Events[0].EventDate != "2026-12-24" {
		t.Fatalf("expected days=7 to return 1 event on 2026-12-24, got windowDays=%d total=%d events=%+v", resp.WindowDays, resp.Total, resp.Events)
	}

	if rec := getEvents("?days=0"); rec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for days=0, got %d", rec.Code)
	}

	// 3. Category filter: ?category=capital -> 1 event in 14-day window (moutai 2026-12-18 dividend)
	rec = getEvents("?category=capital")
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200 for capital filter, got %d", rec.Code)
	}
	resp.Events = nil
	if err := json.NewDecoder(rec.Body).Decode(&resp); err != nil {
		t.Fatalf("decode filtered events: %v", err)
	}
	if resp.Total != 1 {
		t.Fatalf("expected 1 capital event in 14-day window, got %d", resp.Total)
	}

	// 4. Invalid category -> 400
	if rec := getEvents("?category=watch"); rec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for invalid category watch, got %d", rec.Code)
	}

	// 5. Clearing moutai to 0 shares excludes moutai events (only midea's 1 recent event remains)
	clearBody := strings.NewReader(`{"companyId":"moutai","shares":0}`)
	clearReq := httptest.NewRequest(http.MethodPost, "/api/v1/holdings/shares", clearBody)
	clearRec := httptest.NewRecorder()
	h.ServeHTTP(clearRec, clearReq)
	if clearRec.Code != http.StatusOK {
		t.Fatalf("clear moutai failed: %d %s", clearRec.Code, clearRec.Body.String())
	}

	rec = getEvents("")
	resp.Events = nil
	if err := json.NewDecoder(rec.Body).Decode(&resp); err != nil {
		t.Fatalf("decode after clear: %v", err)
	}
	if resp.Total != 1 {
		t.Fatalf("expected 1 midea event in 14-day window after clearing moutai, got %d", resp.Total)
	}
	for _, ev := range resp.Events {
		if ev.CompanyID != "midea" {
			t.Fatalf("expected only midea events, got %s", ev.CompanyID)
		}
	}
}

func TestFeedbackReplyFlow(t *testing.T) {
	st, err := store.NewLocalJSONStore(t.TempDir())
	if err != nil {
		t.Fatalf("init store: %v", err)
	}
	api := NewAPI(st)
	api.SetAdminToken("secret-dev-token")

	mux := http.NewServeMux()
	mux.HandleFunc("POST /api/v1/feedbacks", api.CreateFeedback)
	mux.HandleFunc("GET /api/v1/feedbacks", api.ListMyFeedbacks)
	mux.HandleFunc("POST /api/v1/feedbacks/read", api.MarkFeedbacksRead)
	mux.HandleFunc("GET /api/v1/admin/feedbacks", api.AdminListFeedbacks)
	mux.HandleFunc("POST /api/v1/admin/feedbacks/reply", api.AdminReplyFeedback)
	mux.HandleFunc("GET /admin/feedbacks", api.AdminFeedbackPage)
	h := middleware.Auth(true, "user-alice")(mux)

	// 1. Alice submits feedback
	createReq := httptest.NewRequest(http.MethodPost, "/api/v1/feedbacks", strings.NewReader(`{"category":"wishlist","content":"想收录格力电器 000651"}`))
	createReq.Header.Set("X-Dev-OpenID", "user-alice")
	createRec := httptest.NewRecorder()
	h.ServeHTTP(createRec, createReq)
	if createRec.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d: %s", createRec.Code, createRec.Body.String())
	}

	// 2. Admin endpoint rejects missing/wrong token with 403
	badAdminReq := httptest.NewRequest(http.MethodGet, "/api/v1/admin/feedbacks", nil)
	badAdminRec := httptest.NewRecorder()
	h.ServeHTTP(badAdminRec, badAdminReq)
	if badAdminRec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 without admin token, got %d", badAdminRec.Code)
	}

	// 3. Admin lists pending feedbacks -> sees Alice's #1
	adminListReq := httptest.NewRequest(http.MethodGet, "/api/v1/admin/feedbacks?status=pending", nil)
	adminListReq.Header.Set("X-Admin-Token", "secret-dev-token")
	adminListRec := httptest.NewRecorder()
	h.ServeHTTP(adminListRec, adminListReq)
	if adminListRec.Code != http.StatusOK {
		t.Fatalf("expected 200 admin list, got %d", adminListRec.Code)
	}
	var adminList struct {
		Feedbacks []model.UserFeedback `json:"feedbacks"`
		Total     int                  `json:"total"`
	}
	if err := json.NewDecoder(adminListRec.Body).Decode(&adminList); err != nil {
		t.Fatalf("decode admin list: %v", err)
	}
	if adminList.Total != 1 || adminList.Feedbacks[0].ID != 1 {
		t.Fatalf("expected 1 pending feedback, got %+v", adminList)
	}

	// 4. Admin replies to #1
	replyReq := httptest.NewRequest(http.MethodPost, "/api/v1/admin/feedbacks/reply", strings.NewReader(`{"id":1,"replyContent":"收到！格力已排入下一批严选研究池。","status":"accepted"}`))
	replyReq.Header.Set("X-Admin-Token", "secret-dev-token")
	replyRec := httptest.NewRecorder()
	h.ServeHTTP(replyRec, replyReq)
	if replyRec.Code != http.StatusOK {
		t.Fatalf("expected 200 on reply, got %d: %s", replyRec.Code, replyRec.Body.String())
	}

	// 5. Alice fetches GET /api/v1/feedbacks -> sees reply & unreadReplyCount=1
	myReq := httptest.NewRequest(http.MethodGet, "/api/v1/feedbacks", nil)
	myReq.Header.Set("X-Dev-OpenID", "user-alice")
	myRec := httptest.NewRecorder()
	h.ServeHTTP(myRec, myReq)
	if myRec.Code != http.StatusOK {
		t.Fatalf("expected 200 on GET /api/v1/feedbacks, got %d", myRec.Code)
	}
	var myResp struct {
		Feedbacks        []model.UserFeedback `json:"feedbacks"`
		UnreadReplyCount int                  `json:"unreadReplyCount"`
	}
	if err := json.NewDecoder(myRec.Body).Decode(&myResp); err != nil {
		t.Fatalf("decode my feedbacks: %v", err)
	}
	if myResp.UnreadReplyCount != 1 || len(myResp.Feedbacks) != 1 || myResp.Feedbacks[0].ReplyContent == "" || myResp.Feedbacks[0].Status != "accepted" {
		t.Fatalf("unexpected alice inbox: %+v", myResp)
	}

	// 6. Bob fetches GET /api/v1/feedbacks -> user isolation, sees 0
	bobReq := httptest.NewRequest(http.MethodGet, "/api/v1/feedbacks", nil)
	bobReq.Header.Set("X-Dev-OpenID", "user-bob")
	bobRec := httptest.NewRecorder()
	h.ServeHTTP(bobRec, bobReq)
	var bobResp struct {
		Feedbacks        []model.UserFeedback `json:"feedbacks"`
		UnreadReplyCount int                  `json:"unreadReplyCount"`
	}
	_ = json.NewDecoder(bobRec.Body).Decode(&bobResp)
	if len(bobResp.Feedbacks) != 0 || bobResp.UnreadReplyCount != 0 {
		t.Fatalf("expected bob inbox empty, got %+v", bobResp)
	}

	// 7. Alice marks replies read -> unreadReplyCount becomes 0
	readReq := httptest.NewRequest(http.MethodPost, "/api/v1/feedbacks/read", nil)
	readReq.Header.Set("X-Dev-OpenID", "user-alice")
	readRec := httptest.NewRecorder()
	h.ServeHTTP(readRec, readReq)
	if readRec.Code != http.StatusOK {
		t.Fatalf("expected 200 on read, got %d", readRec.Code)
	}

	myReq2 := httptest.NewRequest(http.MethodGet, "/api/v1/feedbacks", nil)
	myReq2.Header.Set("X-Dev-OpenID", "user-alice")
	myRec2 := httptest.NewRecorder()
	h.ServeHTTP(myRec2, myReq2)
	var myResp2 struct {
		UnreadReplyCount int `json:"unreadReplyCount"`
	}
	_ = json.NewDecoder(myRec2.Body).Decode(&myResp2)
	if myResp2.UnreadReplyCount != 0 {
		t.Fatalf("expected unreadReplyCount=0 after mark read, got %d", myResp2.UnreadReplyCount)
	}

	// 8. Admin HTML page serves 200
	pageReq := httptest.NewRequest(http.MethodGet, "/admin/feedbacks", nil)
	pageRec := httptest.NewRecorder()
	h.ServeHTTP(pageRec, pageReq)
	if pageRec.Code != http.StatusOK || !strings.Contains(pageRec.Body.String(), "开发者许愿回信台") {
		t.Fatalf("expected admin HTML page, got %d", pageRec.Code)
	}
}

type stubCronJob struct {
	name string
	runs int
}

func (s *stubCronJob) Name() string { return s.name }
func (s *stubCronJob) Run(_ context.Context) error {
	s.runs++
	return nil
}

func TestAdminRunCron(t *testing.T) {
	st, err := store.NewLocalJSONStore(t.TempDir())
	if err != nil {
		t.Fatalf("init store: %v", err)
	}
	job := &stubCronJob{name: "stub_sync"}
	api := NewAPI(st)
	api.SetAdminToken("cron-secret")
	api.SetCronRegistry(jobs.NewRegistry(job))

	mux := http.NewServeMux()
	api.RegisterRoutes(mux)
	h := middleware.Auth(false, "dev-openid-local")(mux)

	// 1. Missing/invalid admin token -> 403
	req := httptest.NewRequest(http.MethodPost, "/api/v1/admin/cron/run", strings.NewReader(`{"job":"stub_sync"}`))
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 without admin token, got %d", rec.Code)
	}

	// 2. Missing job name -> 400 with available list
	req = httptest.NewRequest(http.MethodPost, "/api/v1/admin/cron/run", strings.NewReader(`{}`))
	req.Header.Set("X-Admin-Token", "cron-secret")
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusBadRequest || !strings.Contains(rec.Body.String(), "stub_sync") {
		t.Fatalf("expected 400 with available jobs, got %d: %s", rec.Code, rec.Body.String())
	}

	// 3. Valid job -> 200 and executes job
	req = httptest.NewRequest(http.MethodPost, "/api/v1/admin/cron/run", strings.NewReader(`{"job":"stub_sync"}`))
	req.Header.Set("X-Admin-Token", "cron-secret")
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK || job.runs != 1 {
		t.Fatalf("expected 200 and runs=1, got code=%d runs=%d body=%s", rec.Code, job.runs, rec.Body.String())
	}
}
