package middleware

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestAuthProdMode(t *testing.T) {
	okHandler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Got-OpenID", OpenIDFromContext(r.Context()))
		w.WriteHeader(http.StatusOK)
	})

	h := Auth(false, "dev-openid-local")(okHandler)

	// 1. Missing X-WX-OPENID on normal API -> 401
	req := httptest.NewRequest(http.MethodGet, "/api/v1/bootstrap", nil)
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 without openid, got %d", rec.Code)
	}

	// 2. X-Dev-OpenID must be rejected in prod mode
	req = httptest.NewRequest(http.MethodGet, "/api/v1/bootstrap", nil)
	req.Header.Set("X-Dev-OpenID", "spoofed-user")
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 for X-Dev-OpenID in prod, got %d", rec.Code)
	}

	// 3. Valid X-WX-OPENID -> 200
	req = httptest.NewRequest(http.MethodGet, "/api/v1/bootstrap", nil)
	req.Header.Set("X-WX-OPENID", "real-wx-openid")
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK || rec.Header().Get("X-Got-OpenID") != "real-wx-openid" {
		t.Fatalf("expected 200 with real-wx-openid, got %d (%q)", rec.Code, rec.Header().Get("X-Got-OpenID"))
	}

	// 4. Health, admin UI, and admin APIs bypass X-WX-OPENID (they use X-Admin-Token)
	for _, p := range []string{"/api/v1/health", "/admin/feedbacks", "/api/v1/admin/feedbacks", "/api/v1/admin/cron/run"} {
		req = httptest.NewRequest(http.MethodGet, p, nil)
		rec = httptest.NewRecorder()
		h.ServeHTTP(rec, req)
		if rec.Code != http.StatusOK {
			t.Fatalf("expected 200 for %s, got %d", p, rec.Code)
		}
	}
}
