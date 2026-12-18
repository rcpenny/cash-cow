package handler

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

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
	mux.HandleFunc("GET /api/v1/bootstrap", api.Bootstrap)
	mux.HandleFunc("POST /api/v1/holdings/punch", api.PunchCompany)
	mux.HandleFunc("DELETE /api/v1/holdings/{companyId}", api.RemoveCompany)
	mux.HandleFunc("PATCH /api/v1/holdings/{companyId}/shares", api.UpdateShares)
	mux.HandleFunc("POST /api/v1/punch-card/buy-pack", api.BuyPunchPack)
	mux.HandleFunc("POST /api/v1/dev/onboarding-empty", api.ResetOnboardingEmpty)
	return middleware.Auth(true, "test-openid")(mux)
}

func doReq(t *testing.T, h http.Handler, method, path string, body any) (*httptest.ResponseRecorder, *model.UserGroupState) {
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
		var st model.UserGroupState
		if err := json.NewDecoder(rec.Body).Decode(&st); err != nil {
			t.Fatalf("decode state: %v", err)
		}
		return rec, &st
	}
	return rec, nil
}

func TestPunchCardLifecycle(t *testing.T) {
	h := setupTestServer(t)

	// 1. Default state has 4/4 free punches used -> punching a 5th returns 402
	rec, _ := doReq(t, h, http.MethodPost, "/api/v1/holdings/punch", map[string]any{
		"companyId": "yili",
		"shares":    3000,
		"reason":    "高股息乳业龙头",
	})
	if rec.Code != http.StatusPaymentRequired {
		t.Fatalf("expected 402 when 4/4 punches used, got %d", rec.Code)
	}

	// 2. Buy a +4 pack -> purchasedBatches = 1
	rec, st := doReq(t, h, http.MethodPost, "/api/v1/punch-card/buy-pack", nil)
	if rec.Code != http.StatusOK || st.PurchasedBatches != 1 {
		t.Fatalf("buy-pack failed: code=%d batches=%d", rec.Code, st.PurchasedBatches)
	}

	// 2B. Shares < 100 returns 400 (100-share minimum validation)
	rec, _ = doReq(t, h, http.MethodPost, "/api/v1/holdings/punch", map[string]any{
		"companyId": "yili",
		"shares":    50,
	})
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 when shares < 100, got %d", rec.Code)
	}

	// 3. Punch Yili with shares & reason -> succeeds, records punchedAt & reason
	rec, st = doReq(t, h, http.MethodPost, "/api/v1/holdings/punch", map[string]any{
		"companyId": "yili",
		"shares":    4000,
		"reason":    "高股息乳业龙头",
	})
	if rec.Code != http.StatusOK || len(st.PunchHistory) != 5 || st.Holdings["yili"] != 4000 {
		t.Fatalf("punch yili failed: code=%d punches=%d shares=%d", rec.Code, len(st.PunchHistory), st.Holdings["yili"])
	}
	last := st.PunchHistory[4]
	if last.Reason != "高股息乳业龙头" || last.PunchedAt == "" {
		t.Fatalf("expected reason and punchedAt to be recorded, got %+v", last)
	}

	// 4. PATCH shares does not touch punchHistory
	rec, st = doReq(t, h, http.MethodPatch, "/api/v1/holdings/yili/shares", map[string]any{"shares": 5000})
	if rec.Code != http.StatusOK || st.Holdings["yili"] != 5000 || len(st.PunchHistory) != 5 {
		t.Fatalf("patch shares failed: code=%d shares=%d punches=%d", rec.Code, st.Holdings["yili"], len(st.PunchHistory))
	}

	// 5. Undo Yili within 10 minutes -> refunds hole #5!
	rec, st = doReq(t, h, http.MethodDelete, "/api/v1/holdings/yili?undo=true", nil)
	if rec.Code != http.StatusOK || len(st.PunchHistory) != 4 || st.Holdings["yili"] != 0 {
		t.Fatalf("undo yili failed: code=%d punches=%d", rec.Code, len(st.PunchHistory))
	}

	// 6. Attempt undo on Moutai (punched in 2025, expired > 10 min) -> returns 409
	rec, _ = doReq(t, h, http.MethodDelete, "/api/v1/holdings/moutai?undo=true", nil)
	if rec.Code != http.StatusConflict {
		t.Fatalf("expected 409 for expired undo, got %d", rec.Code)
	}

	// 7. Regular remove on Midea -> keeps punchHistory len 4, marks active=false
	rec, st = doReq(t, h, http.MethodDelete, "/api/v1/holdings/midea", nil)
	if rec.Code != http.StatusOK || len(st.PunchHistory) != 4 || st.PunchHistory[3].Active {
		t.Fatalf("regular remove failed: code=%d punches=%+v", rec.Code, st.PunchHistory)
	}

	// 8. Onboarding empty state persists across bootstrap
	rec, st = doReq(t, h, http.MethodPost, "/api/v1/dev/onboarding-empty", nil)
	if rec.Code != http.StatusOK || len(st.Order) != 0 || len(st.PunchHistory) != 0 {
		t.Fatalf("onboarding-empty failed: code=%d order=%d", rec.Code, len(st.Order))
	}
	rec, st = doReq(t, h, http.MethodGet, "/api/v1/bootstrap", nil)
	if rec.Code != http.StatusOK || len(st.Order) != 0 || len(st.PunchHistory) != 0 {
		t.Fatalf("bootstrap after onboarding-empty should stay empty, got order=%d punches=%d", len(st.Order), len(st.PunchHistory))
	}
	_ = time.Now()
}
