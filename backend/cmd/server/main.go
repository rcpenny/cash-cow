package main

import (
	"log"
	"net/http"

	"cashcow-backend/internal/config"
	"cashcow-backend/internal/handler"
	"cashcow-backend/internal/store"
)

func main() {
	cfg := config.Load()

	st, err := store.NewLocalJSONStore(cfg.DataDir)
	if err != nil {
		log.Fatalf("init local store failed: %v", err)
	}

	api := handler.NewAPIWithConfig(st, cfg)
	root := handler.NewRouter(api, cfg.AllowDevAuth, cfg.DevOpenID)

	addr := "127.0.0.1:" + cfg.Port
	log.Printf("🐄 CASH COW Go backend listening on http://%s (dataDir=%s, mockPay=%v)", addr, cfg.DataDir, cfg.AllowMockPay)
	if err := http.ListenAndServe(addr, root); err != nil {
		log.Fatalf("server error: %v", err)
	}
}
