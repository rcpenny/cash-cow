package jobs

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"net/url"
	"os"
	"strings"
	"time"
	"unicode/utf8"

	"cashcow-backend/internal/model"
	"cashcow-backend/internal/store"
)

const (
	DefaultCNINFOEndpoint = "http://www.cninfo.com.cn/new/hisAnnouncement/query"
	DefaultCNINFOStatic   = "http://static.cninfo.com.cn/"
	DefaultLLMEndpoint    = "https://api.openai.com/v1/chat/completions"
	DefaultLLMModel       = "gpt-4o-mini"
)

// EventEditorialSystemPrompt 内置「动态」Tab 3 条话术铁律，供 LLM 将公告/新闻初筛成草稿。
const EventEditorialSystemPrompt = `你是 OAKTREE CLUB（橡树俱乐部）个人控股集团的厂长简报编辑。请把上市公司公开公告整理成面向公司小股东（老板视角）的一句话动态草稿。
必须严格遵守 3 条铁律：
1. 实事求是，绝不吹牛（严禁使用“兜底十年”“封神”“稳赢”“必涨”等浮夸词）。
2. 实打实的好事大方开心（分红创新高、注销式回购、爆品出圈，用老板的踏实欣慰口吻）。
3. 客观事实（factSummary）与所有者视角（ownerTake）均严格控制在 50 字以内（one-liner），事实与视角分离。

只返回严格 JSON，不要包含 Markdown 代码块：
{"category":"capital|product|mgmt","factSummary":"≤50字客观事实","ownerTake":"≤50字所有者视角短评"}`

// ScrapeCompanyEventsJob 定时从公开公告源抓取严选公司最新高信噪比动态，
// 经可选 LLM 润色后一律落为 status="draft" 草稿，等待人工 5 分钟审核后改 published。
type ScrapeCompanyEventsJob struct {
	Store          store.Store
	HTTPClient     *http.Client
	CNINFOEndpoint string
	LLMEndpoint    string
	LLMAPIKey      string
	LLMModel       string
	LookbackDays   int
	NowFunc        func() time.Time
}

func NewScrapeCompanyEventsJob(st store.Store) *ScrapeCompanyEventsJob {
	llmEndpoint := strings.TrimSpace(os.Getenv("LLM_API_URL"))
	if llmEndpoint == "" {
		llmEndpoint = DefaultLLMEndpoint
	}
	llmModel := strings.TrimSpace(os.Getenv("LLM_MODEL"))
	if llmModel == "" {
		llmModel = DefaultLLMModel
	}
	return &ScrapeCompanyEventsJob{
		Store:          st,
		HTTPClient:     &http.Client{Timeout: 12 * time.Second},
		CNINFOEndpoint: DefaultCNINFOEndpoint,
		LLMEndpoint:    llmEndpoint,
		LLMAPIKey:      strings.TrimSpace(os.Getenv("LLM_API_KEY")),
		LLMModel:       llmModel,
		LookbackDays:   30,
		NowFunc:        time.Now,
	}
}

func (j *ScrapeCompanyEventsJob) Name() string {
	return "scrape_company_events"
}

type rawAnnouncement struct {
	Title     string
	EventDate string
	SourceURL string
	Source    string
}

type cninfoQueryResponse struct {
	Announcements []struct {
		AnnouncementTitle string `json:"announcementTitle"`
		AnnouncementTime  int64  `json:"announcementTime"` // 毫秒时间戳
		AdjunctURL        string `json:"adjunctUrl"`
	} `json:"announcements"`
}

func (j *ScrapeCompanyEventsJob) Run(ctx context.Context) error {
	companies, err := j.Store.GetCompanies()
	if err != nil {
		return fmt.Errorf("load companies: %w", err)
	}
	existing, err := j.Store.GetCompanyEvents()
	if err != nil {
		return fmt.Errorf("load existing events: %w", err)
	}

	seen := make(map[string]bool, len(existing))
	var maxID uint64
	for _, ev := range existing {
		if ev.ID > maxID {
			maxID = ev.ID
		}
		if ev.SourceURL != "" {
			seen[ev.CompanyID+"|url|"+ev.SourceURL] = true
		}
		seen[ev.CompanyID+"|fact|"+ev.EventDate+"|"+ev.FactSummary] = true
	}

	now := time.Now()
	if j.NowFunc != nil {
		now = j.NowFunc()
	}
	lookback := j.LookbackDays
	if lookback <= 0 {
		lookback = 30
	}
	startDate := now.AddDate(0, 0, -lookback).Format("2006-01-02")
	endDate := now.Format("2006-01-02")

	added := 0
	for _, comp := range companies {
		// 当前公告直连支持 A 股（.SH / .SZ）；港美股可后续扩展 HKEX / SEC 适配器
		if !strings.HasSuffix(comp.Code, ".SH") && !strings.HasSuffix(comp.Code, ".SZ") {
			continue
		}
		items, fetchErr := j.fetchCNINFO(ctx, comp, startDate, endDate)
		if fetchErr != nil {
			log.Printf("[scrape_company_events] warn: fetch %s (%s) failed: %v", comp.Name, comp.Code, fetchErr)
			continue
		}

		for _, raw := range items {
			cat, keep := classifyAnnouncement(raw.Title)
			if !keep {
				continue
			}
			if raw.SourceURL != "" && seen[comp.ID+"|url|"+raw.SourceURL] {
				continue
			}

			fact := trimRunes(cleanAnnouncementTitle(raw.Title), 50)
			take := fmt.Sprintf("[待审草稿] %s发布新动态，请结合所有者视角润色。", comp.Name)
			finalCat := cat

			if j.LLMAPIKey != "" {
				if llmCat, llmFact, llmTake, llmErr := j.distillWithLLM(ctx, comp, raw); llmErr == nil {
					if model.ValidEventCategories[llmCat] {
						finalCat = llmCat
					}
					if llmFact != "" {
						fact = trimRunes(llmFact, 50)
					}
					if llmTake != "" {
						take = trimRunes(llmTake, 50)
					}
				} else {
					log.Printf("[scrape_company_events] warn: llm distill %s failed (fallback to raw draft): %v", comp.Name, llmErr)
				}
			}

			factKey := comp.ID + "|fact|" + raw.EventDate + "|" + fact
			if seen[factKey] {
				continue
			}

			maxID++
			draft := model.CompanyEvent{
				ID:          maxID,
				CompanyID:   comp.ID,
				Category:    finalCat,
				EventDate:   raw.EventDate,
				FactSummary: fact,
				OwnerTake:   take,
				SourceName:  raw.Source,
				SourceURL:   raw.SourceURL,
				Status:      model.EventStatusDraft,
			}
			existing = append(existing, draft)
			if raw.SourceURL != "" {
				seen[comp.ID+"|url|"+raw.SourceURL] = true
			}
			seen[factKey] = true
			added++
		}
	}

	if added > 0 {
		if err := j.Store.SaveCompanyEvents(existing); err != nil {
			return fmt.Errorf("save drafted events: %w", err)
		}
	}
	log.Printf("[scrape_company_events] scanned %d companies, added %d draft event(s)", len(companies), added)
	return nil
}

func (j *ScrapeCompanyEventsJob) fetchCNINFO(ctx context.Context, comp model.Company, startDate, endDate string) ([]rawAnnouncement, error) {
	endpoint := j.CNINFOEndpoint
	if endpoint == "" {
		endpoint = DefaultCNINFOEndpoint
	}
	client := j.HTTPClient
	if client == nil {
		client = &http.Client{Timeout: 12 * time.Second}
	}

	stockCode := strings.Split(comp.Code, ".")[0]
	column := "sse"
	sourceName := "上交所公告"
	if strings.HasSuffix(comp.Code, ".SZ") {
		column = "szse"
		sourceName = "深交所公告"
	}

	form := url.Values{}
	form.Set("pageNum", "1")
	form.Set("pageSize", "15")
	form.Set("column", column)
	form.Set("tabName", "fulltext")
	form.Set("stock", stockCode)
	form.Set("seDate", startDate+"~"+endDate)
	form.Set("isHLtitle", "false")

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, strings.NewReader(form.Encode()))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	req.Header.Set("User-Agent", "Mozilla/5.0 (compatible; CashCowCron/1.0)")

	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("cninfo HTTP %d", resp.StatusCode)
	}

	var parsed cninfoQueryResponse
	if err := json.NewDecoder(resp.Body).Decode(&parsed); err != nil {
		return nil, fmt.Errorf("decode cninfo: %w", err)
	}

	out := make([]rawAnnouncement, 0, len(parsed.Announcements))
	for _, a := range parsed.Announcements {
		title := strings.TrimSpace(a.AnnouncementTitle)
		if title == "" {
			continue
		}
		evDate := endDate
		if a.AnnouncementTime > 0 {
			evDate = time.UnixMilli(a.AnnouncementTime).Format("2006-01-02")
		}
		srcURL := ""
		if a.AdjunctURL != "" {
			if strings.HasPrefix(a.AdjunctURL, "http") {
				srcURL = a.AdjunctURL
			} else {
				srcURL = DefaultCNINFOStatic + strings.TrimLeft(a.AdjunctURL, "/")
			}
		}
		out = append(out, rawAnnouncement{
			Title:     title,
			EventDate: evDate,
			SourceURL: srcURL,
			Source:    sourceName,
		})
	}
	return out, nil
}

// classifyAnnouncement 过滤常规程序性噪音公告，只保留高信噪比经营/资本/治理公告并归类。
func classifyAnnouncement(title string) (category string, keep bool) {
	noiseKeywords := []string{
		"法律意见书", "独立董事", "监事会", "担保", "质押", "委托理财",
		"续聘会计师", "召开通知", "决议公告", "摘要", "英文版", "更正公告",
		"证券变动月报表", "翌日披露报表",
	}
	for _, kw := range noiseKeywords {
		if strings.Contains(title, kw) {
			return "", false
		}
	}

	capitalKeywords := []string{"权益分派", "利润分配", "分红", "回购", "注销", "增持", "股份转让"}
	for _, kw := range capitalKeywords {
		if strings.Contains(title, kw) {
			return model.EventCategoryCapital, true
		}
	}

	productKeywords := []string{"投产", "建厂", "产能", "新品", "研发", "海外", "项目投资"}
	for _, kw := range productKeywords {
		if strings.Contains(title, kw) {
			return model.EventCategoryProduct, true
		}
	}

	mgmtKeywords := []string{"股东大会", "致股东", "董事长", "总经理", "股权激励", "战略合作"}
	for _, kw := range mgmtKeywords {
		if strings.Contains(title, kw) {
			return model.EventCategoryMgmt, true
		}
	}

	return "", false
}

func cleanAnnouncementTitle(title string) string {
	s := strings.ReplaceAll(title, "<em>", "")
	s = strings.ReplaceAll(s, "</em>", "")
	return strings.TrimSpace(s)
}

func trimRunes(s string, maxRunes int) string {
	if utf8.RuneCountInString(s) <= maxRunes {
		return s
	}
	runes := []rune(s)
	return string(runes[:maxRunes])
}

type llmChatRequest struct {
	Model       string           `json:"model"`
	Temperature float64          `json:"temperature"`
	Messages    []llmChatMessage `json:"messages"`
}

type llmChatMessage struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}

type llmChatResponse struct {
	Choices []struct {
		Message struct {
			Content string `json:"content"`
		} `json:"message"`
	} `json:"choices"`
}

type llmEventDraft struct {
	Category    string `json:"category"`
	FactSummary string `json:"factSummary"`
	OwnerTake   string `json:"ownerTake"`
}

func (j *ScrapeCompanyEventsJob) distillWithLLM(ctx context.Context, comp model.Company, raw rawAnnouncement) (string, string, string, error) {
	endpoint := j.LLMEndpoint
	if endpoint == "" {
		endpoint = DefaultLLMEndpoint
	}
	modelName := j.LLMModel
	if modelName == "" {
		modelName = DefaultLLMModel
	}
	client := j.HTTPClient
	if client == nil {
		client = &http.Client{Timeout: 12 * time.Second}
	}

	userPrompt := fmt.Sprintf("公司：%s (%s)\n日期：%s\n信源：%s\n公告标题：%s",
		comp.Name, comp.Code, raw.EventDate, raw.Source, cleanAnnouncementTitle(raw.Title))

	payload := llmChatRequest{
		Model:       modelName,
		Temperature: 0.3,
		Messages: []llmChatMessage{
			{Role: "system", Content: EventEditorialSystemPrompt},
			{Role: "user", Content: userPrompt},
		},
	}
	bodyBytes, err := json.Marshal(payload)
	if err != nil {
		return "", "", "", err
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, bytes.NewReader(bodyBytes))
	if err != nil {
		return "", "", "", err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+j.LLMAPIKey)

	resp, err := client.Do(req)
	if err != nil {
		return "", "", "", err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return "", "", "", fmt.Errorf("llm HTTP %d", resp.StatusCode)
	}

	var parsed llmChatResponse
	if err := json.NewDecoder(resp.Body).Decode(&parsed); err != nil {
		return "", "", "", err
	}
	if len(parsed.Choices) == 0 {
		return "", "", "", fmt.Errorf("empty llm choices")
	}

	rawContent := strings.TrimSpace(parsed.Choices[0].Message.Content)
	rawContent = strings.TrimPrefix(rawContent, "```json")
	rawContent = strings.TrimPrefix(rawContent, "```")
	rawContent = strings.TrimSuffix(rawContent, "```")
	rawContent = strings.TrimSpace(rawContent)

	var draft llmEventDraft
	if err := json.Unmarshal([]byte(rawContent), &draft); err != nil {
		return "", "", "", fmt.Errorf("parse llm draft json: %w", err)
	}
	return strings.ToLower(strings.TrimSpace(draft.Category)),
		strings.TrimSpace(draft.FactSummary),
		strings.TrimSpace(draft.OwnerTake),
		nil
}
