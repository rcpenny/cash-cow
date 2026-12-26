package jobs

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"cashcow-backend/internal/model"
	"cashcow-backend/internal/store"
)

func TestScrapeCompanyEventsJob_WithLLMAndIdempotency(t *testing.T) {
	st, err := store.NewLocalJSONStore(t.TempDir())
	if err != nil {
		t.Fatalf("init store: %v", err)
	}
	// 仅放 1 家 A 股测试，避免触发多余请求
	if err := st.SaveCompanies([]model.Company{model.CompanyByID["midea"]}); err != nil {
		t.Fatalf("save companies: %v", err)
	}
	// 预置 1 条已发布事件，确保任务不会覆盖或改动已发布数据
	if err := st.SaveCompanyEvents([]model.CompanyEvent{
		{
			ID:          1,
			CompanyID:   "midea",
			Category:    model.EventCategoryCapital,
			EventDate:   "2026-12-11",
			FactSummary: "已发布旧事件",
			OwnerTake:   "旧视角",
			SourceName:  "深交所公告",
			Status:      model.EventStatusPublished,
		},
	}); err != nil {
		t.Fatalf("seed events: %v", err)
	}

	ts := time.Date(2026, 12, 24, 10, 0, 0, 0, time.UTC).UnixMilli()
	cninfoSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_ = json.NewEncoder(w).Encode(map[string]any{
			"announcements": []map[string]any{
				{
					"announcementTitle": "关于独立董事辞职的法律意见书",
					"announcementTime":  ts,
					"adjunctUrl":        "finalpage/noise.PDF",
				},
				{
					"announcementTitle": "关于2026年度利润分配预案的公告",
					"announcementTime":  ts,
					"adjunctUrl":        "finalpage/div2026.PDF",
				},
			},
		})
	}))
	defer cninfoSrv.Close()

	llmCalls := 0
	llmSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		llmCalls++
		if r.Header.Get("Authorization") != "Bearer test-key" {
			w.WriteHeader(http.StatusUnauthorized)
			return
		}
		_ = json.NewEncoder(w).Encode(map[string]any{
			"choices": []map[string]any{
				{
					"message": map[string]any{
						"content": `{"category":"capital","factSummary":"美的发布2026年度利润分配预案，维持高比例现金分红。","ownerTake":"年底又见真金白银分红预案，当这群制造高手的老板挺踏实！"}`,
					},
				},
			},
		})
	}))
	defer llmSrv.Close()

	job := &ScrapeCompanyEventsJob{
		Store:          st,
		HTTPClient:     cninfoSrv.Client(),
		CNINFOEndpoint: cninfoSrv.URL,
		LLMEndpoint:    llmSrv.URL,
		LLMAPIKey:      "test-key",
		LLMModel:       "test-model",
		LookbackDays:   30,
		NowFunc:        func() time.Time { return time.Date(2026, 12, 26, 0, 0, 0, 0, time.UTC) },
	}

	if err := job.Run(context.Background()); err != nil {
		t.Fatalf("first run failed: %v", err)
	}
	if llmCalls != 1 {
		t.Fatalf("expected 1 llm call (noise filtered out), got %d", llmCalls)
	}

	events, err := st.GetCompanyEvents()
	if err != nil {
		t.Fatalf("get events: %v", err)
	}
	if len(events) != 2 {
		t.Fatalf("expected 2 events (1 published + 1 draft), got %d", len(events))
	}
	if events[0].Status != model.EventStatusPublished {
		t.Fatalf("existing published event mutated: %+v", events[0])
	}
	draft := events[1]
	if draft.Status != model.EventStatusDraft {
		t.Fatalf("new scraped event must be draft, got %q", draft.Status)
	}
	if draft.Category != model.EventCategoryCapital || !strings.Contains(draft.FactSummary, "利润分配") {
		t.Fatalf("unexpected draft content: %+v", draft)
	}
	if !strings.HasSuffix(draft.SourceURL, "finalpage/div2026.PDF") {
		t.Fatalf("unexpected sourceURL: %q", draft.SourceURL)
	}

	// 二次重跑必须幂等，不重复调用 LLM、不产生重复草稿
	if err := job.Run(context.Background()); err != nil {
		t.Fatalf("second run failed: %v", err)
	}
	if llmCalls != 1 {
		t.Fatalf("expected idempotent rerun with 0 extra llm calls, got total %d", llmCalls)
	}
	events2, _ := st.GetCompanyEvents()
	if len(events2) != 2 {
		t.Fatalf("expected still 2 events after rerun, got %d", len(events2))
	}
}

func TestScrapeCompanyEventsJob_FallbackWithoutLLMKey(t *testing.T) {
	st, err := store.NewLocalJSONStore(t.TempDir())
	if err != nil {
		t.Fatalf("init store: %v", err)
	}
	if err := st.SaveCompanies([]model.Company{model.CompanyByID["moutai"]}); err != nil {
		t.Fatalf("save companies: %v", err)
	}
	if err := st.SaveCompanyEvents([]model.CompanyEvent{}); err != nil {
		t.Fatalf("clear events: %v", err)
	}

	ts := time.Date(2026, 12, 20, 10, 0, 0, 0, time.UTC).UnixMilli()
	cninfoSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_ = json.NewEncoder(w).Encode(map[string]any{
			"announcements": []map[string]any{
				{
					"announcementTitle": "关于以集中竞价方式回购股份并注销的公告",
					"announcementTime":  ts,
					"adjunctUrl":        "finalpage/buyback.PDF",
				},
			},
		})
	}))
	defer cninfoSrv.Close()

	job := &ScrapeCompanyEventsJob{
		Store:          st,
		HTTPClient:     cninfoSrv.Client(),
		CNINFOEndpoint: cninfoSrv.URL,
		LLMAPIKey:      "", // 无 LLM key 降级
		LookbackDays:   30,
		NowFunc:        func() time.Time { return time.Date(2026, 12, 26, 0, 0, 0, 0, time.UTC) },
	}

	if err := job.Run(context.Background()); err != nil {
		t.Fatalf("run without LLM key failed: %v", err)
	}
	events, err := st.GetCompanyEvents()
	if err != nil {
		t.Fatalf("get events: %v", err)
	}
	found := false
	for _, ev := range events {
		if strings.HasSuffix(ev.SourceURL, "finalpage/buyback.PDF") {
			found = true
			if ev.Status != model.EventStatusDraft || ev.Category != model.EventCategoryCapital {
				t.Fatalf("unexpected fallback draft: %+v", ev)
			}
			if !strings.Contains(ev.OwnerTake, "[待审草稿]") {
				t.Fatalf("expected fallback placeholder ownerTake, got %q", ev.OwnerTake)
			}
		}
	}
	if !found {
		t.Fatalf("expected buyback draft event to be saved")
	}
}
