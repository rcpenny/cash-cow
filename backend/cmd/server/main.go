package main

import (
	"log"
	"net/http"

	"cashcow-backend/internal/config"
	"cashcow-backend/internal/handler"
	"cashcow-backend/internal/middleware"
	"cashcow-backend/internal/store"
)

func main() {
	cfg := config.Load()

	st, err := store.NewLocalJSONStore(cfg.DataDir)
	if err != nil {
		log.Fatalf("init local store failed: %v", err)
	}

	api := handler.NewAPI(st)
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/v1/health", api.Health)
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

	root := middleware.CORS(middleware.Auth(cfg.AllowDevAuth, cfg.DevOpenID)(mux))

	addr := "127.0.0.1:" + cfg.Port
	log.Printf("🐄 CASH COW Go backend listening on http://%s (dataDir=%s)", addr, cfg.DataDir)
	if err := http.ListenAndServe(addr, root); err != nil {
		log.Fatalf("server error: %v", err)
	}
}
