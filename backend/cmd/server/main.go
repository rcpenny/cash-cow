package main

import (
	"log"
	"net/http"
	"os"

	"cashcow-backend/internal/config"
	"cashcow-backend/internal/handler"
	"cashcow-backend/internal/jobs"
	"cashcow-backend/internal/middleware"
	"cashcow-backend/internal/store"
)

func main() {
	cfg := config.Load()

	st, storeMode, cleanup, err := store.Open(cfg.MySQLDSN, cfg.DataDir)
	if err != nil {
		log.Fatalf("%v", err)
	}
	defer cleanup()

	api := handler.NewAPI(st)
	api.SetAdminToken(cfg.AdminToken)
	api.SetStoreMode(storeMode)
	api.SetCronRegistry(jobs.NewRegistry(
		jobs.NewSyncFXRatesJob(st),
		jobs.NewSyncCompanyTTMJob(st),
		jobs.NewScrapeCompanyEventsJob(st),
	))

	mux := http.NewServeMux()
	api.RegisterRoutes(mux)

	root := middleware.CORS(middleware.Auth(cfg.AllowDevAuth, cfg.DevOpenID)(mux))

	bindHost := os.Getenv("BIND_HOST")
	addr := bindHost + ":" + cfg.Port
	logMode := storeMode
	if storeMode == "local-json" {
		logMode = storeMode + " (" + cfg.DataDir + ")"
	}
	log.Printf("🌳 OAKTREE CLUB Go backend listening on http://%s (store=%s, allowDevAuth=%v)", addr, logMode, cfg.AllowDevAuth)
	if err := http.ListenAndServe(addr, root); err != nil {
		log.Fatalf("server error: %v", err)
	}
}
