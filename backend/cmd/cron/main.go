package main

import (
	"context"
	"flag"
	"fmt"
	"log"
	"strings"
	"time"

	"cashcow-backend/internal/config"
	"cashcow-backend/internal/jobs"
	"cashcow-backend/internal/store"
)

func main() {
	jobName := flag.String("job", "", "Name of the cron job to execute (e.g. sync_fx_rates)")
	listFlag := flag.Bool("list", false, "List all registered cron jobs")
	flag.Parse()

	cfg := config.Load()

	var (
		st        store.Store
		storeMode string
		cleanup   func()
	)
	if cfg.MySQLDSN != "" {
		ms, err := store.NewMySQLStore(cfg.MySQLDSN)
		if err != nil {
			log.Fatalf("init mysql store failed: %v", err)
		}
		st = ms
		storeMode = "mysql"
		cleanup = func() { _ = ms.Close() }
	} else {
		ls, err := store.NewLocalJSONStore(cfg.DataDir)
		if err != nil {
			log.Fatalf("init local store failed: %v", err)
		}
		st = ls
		storeMode = "local-json (" + cfg.DataDir + ")"
		cleanup = func() {}
	}
	defer cleanup()

	reg := jobs.NewRegistry(
		jobs.NewSyncFXRatesJob(st),
		jobs.NewSyncCompanyTTMJob(st),
		jobs.NewScrapeCompanyEventsJob(st),
	)

	if *listFlag || *jobName == "" {
		fmt.Printf("Available cron jobs: %s\n", strings.Join(reg.Names(), ", "))
		if *jobName == "" && !*listFlag {
			log.Fatalf("missing -job flag")
		}
		return
	}

	ctx, cancel := context.WithTimeout(context.Background(), 90*time.Second)
	defer cancel()

	start := time.Now()
	log.Printf("⏱ running cron job %q (store=%s)...", *jobName, storeMode)
	if err := reg.Run(ctx, *jobName); err != nil {
		log.Fatalf("❌ cron job %q failed: %v", *jobName, err)
	}
	log.Printf("✅ cron job %q finished in %s", *jobName, time.Since(start).Round(time.Millisecond))
}
