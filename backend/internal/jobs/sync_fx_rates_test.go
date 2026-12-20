package jobs

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"

	"cashcow-backend/internal/store"
)

func TestSyncFXRatesJobSuccess(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{
			"result": "success",
			"base_code": "CNY",
			"rates": {
				"CNY": 1,
				"HKD": 1.1111111111,
				"USD": 0.14
			}
		}`))
	}))
	defer srv.Close()

	st, err := store.NewLocalJSONStore(t.TempDir())
	if err != nil {
		t.Fatalf("init store: %v", err)
	}

	job := &SyncFXRatesJob{
		Store:      st,
		HTTPClient: srv.Client(),
		Endpoint:   srv.URL,
		Currencies: []string{"HKD", "USD"},
	}

	reg := NewRegistry(job)
	if err := reg.Run(context.Background(), "sync_fx_rates"); err != nil {
		t.Fatalf("run sync_fx_rates: %v", err)
	}

	rates, err := st.GetFXRates()
	if err != nil {
		t.Fatalf("get fx rates: %v", err)
	}
	if len(rates) != 2 {
		t.Fatalf("expected 2 rates, got %d", len(rates))
	}
	// 1 / 1.1111111111 = 0.900000
	if rates[0].Currency != "HKD" || rates[0].RateToCNY != "0.900000" {
		t.Fatalf("unexpected HKD rate: %+v", rates[0])
	}
	// 1 / 0.14 = 7.142857
	if rates[1].Currency != "USD" || rates[1].RateToCNY != "7.142857" {
		t.Fatalf("unexpected USD rate: %+v", rates[1])
	}
}

func TestSyncFXRatesJobUpstreamErrorPreservesDefault(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusInternalServerError)
	}))
	defer srv.Close()

	st, err := store.NewLocalJSONStore(t.TempDir())
	if err != nil {
		t.Fatalf("init store: %v", err)
	}

	job := &SyncFXRatesJob{
		Store:      st,
		HTTPClient: srv.Client(),
		Endpoint:   srv.URL,
	}
	if err := job.Run(context.Background()); err == nil {
		t.Fatalf("expected error on upstream 500")
	}

	rates, err := st.GetFXRates()
	if err != nil || len(rates) != 1 || rates[0].Currency != "HKD" {
		t.Fatalf("expected default FX rates preserved, got %+v err=%v", rates, err)
	}
}
