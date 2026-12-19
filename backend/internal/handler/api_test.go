package handler

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"cashcow-backend/internal/domain/summary"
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
	mux.HandleFunc("PUT /api/v1/state", api.SyncState)
	mux.HandleFunc("POST /api/v1/holdings", api.AddHolding)
	mux.HandleFunc("PATCH /api/v1/holdings/{companyId}/shares", api.UpdateShares)
	mux.HandleFunc("DELETE /api/v1/holdings/{companyId}", api.RemoveHolding)
	mux.HandleFunc("POST /api/v1/feedbacks", api.CreateFeedback)
	mux.HandleFunc("POST /api/v1/dev/reset", api.ResetDemo)
	mux.HandleFunc("POST /api/v1/dev/onboarding-empty", api.ResetOnboardingEmpty)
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
		FXRates   []model.FXRate  `json:"fxRates"`
	}
	if err := json.NewDecoder(rec.Body).Decode(&resp); err != nil {
		t.Fatalf("decode companies: %v", err)
	}
	if len(resp.Companies) != 8 || len(resp.FXRates) != 1 {
		t.Fatalf("unexpected catalog size: companies=%d fxRates=%d", len(resp.Companies), len(resp.FXRates))
	}
}

func TestHoldingsLifecycle(t *testing.T) {
	h := setupTestServer(t)

	// 1. Default bootstrap returns 5 demo holdings (moutai, wuliangye, cmb, midea, tencent)
	rec, st := doStateReq(t, h, http.MethodGet, "/api/v1/bootstrap", nil)
	if rec.Code != http.StatusOK || len(st.Holdings) != 5 || st.Holdings["moutai"] != 900 || st.Holdings["tencent"] != 1500 {
		t.Fatalf("bootstrap failed: code=%d holdings=%v", rec.Code, st.Holdings)
	}

	// 2. Adding shares == 0 returns 400
	rec, _ = doStateReq(t, h, http.MethodPost, "/api/v1/holdings", map[string]any{
		"companyId": "yili",
		"shares":    0,
	})
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 when shares == 0, got %d", rec.Code)
	}

	// 3. Adding small shares (> 0, e.g. 10 shares) succeeds
	rec, st = doStateReq(t, h, http.MethodPost, "/api/v1/holdings", map[string]any{
		"companyId": "yili",
		"shares":    10,
	})
	if rec.Code != http.StatusOK || st.Holdings["yili"] != 10 {
		t.Fatalf("add yili failed: code=%d holdings=%v", rec.Code, st.Holdings)
	}

	// 4. PATCH shares updates holding
	rec, st = doStateReq(t, h, http.MethodPatch, "/api/v1/holdings/yili/shares", map[string]any{"shares": 500})
	if rec.Code != http.StatusOK || st.Holdings["yili"] != 500 {
		t.Fatalf("patch shares failed: code=%d shares=%d", rec.Code, st.Holdings["yili"])
	}

	// 5. DELETE removes holding cleanly
	rec, st = doStateReq(t, h, http.MethodDelete, "/api/v1/holdings/midea", nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("delete midea failed: code=%d", rec.Code)
	}
	if _, exists := st.Holdings["midea"]; exists {
		t.Fatalf("expected midea to be deleted, got %v", st.Holdings)
	}

	// 6. PUT /api/v1/state syncs holdings and drops 0-share entries
	rec, st = doStateReq(t, h, http.MethodPut, "/api/v1/state", map[string]any{
		"holdings": map[string]uint64{
			"moutai": 1000,
			"cypc":   0,
		},
	})
	if rec.Code != http.StatusOK || len(st.Holdings) != 1 || st.Holdings["moutai"] != 1000 {
		t.Fatalf("sync state failed: code=%d holdings=%v", rec.Code, st.Holdings)
	}

	// 7. Onboarding empty state persists across bootstrap
	rec, st = doStateReq(t, h, http.MethodPost, "/api/v1/dev/onboarding-empty", nil)
	if rec.Code != http.StatusOK || len(st.Holdings) != 0 {
		t.Fatalf("onboarding-empty failed: code=%d holdings=%v", rec.Code, st.Holdings)
	}
	rec, st = doStateReq(t, h, http.MethodGet, "/api/v1/bootstrap", nil)
	if rec.Code != http.StatusOK || len(st.Holdings) != 0 {
		t.Fatalf("bootstrap after onboarding-empty should stay empty, got %v", st.Holdings)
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
	if resp.BaseCurrency != "CNY" || resp.CompanyCount != 5 || resp.HoldingDays < 1 {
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
