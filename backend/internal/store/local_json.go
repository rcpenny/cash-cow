package store

import (
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"

	"cashcow-backend/internal/model"
)

type LocalJSONStore struct {
	mu      sync.RWMutex
	dataDir string
}

func NewLocalJSONStore(dataDir string) (*LocalJSONStore, error) {
	if err := os.MkdirAll(dataDir, 0o755); err != nil {
		return nil, err
	}
	return &LocalJSONStore{dataDir: dataDir}, nil
}

func (s *LocalJSONStore) filePath(openID string) string {
	safe := strings.Map(func(r rune) rune {
		if (r >= 'a' && r <= 'z') || (r >= 'A' && r <= 'Z') || (r >= '0' && r <= '9') || r == '-' || r == '_' {
			return r
		}
		return '_'
	}, openID)
	if safe == "" {
		safe = "default"
	}
	return filepath.Join(s.dataDir, safe+".json")
}

func normalizeUserState(openID string, st *model.UserState) {
	if st.UserID == 0 {
		st.UserID = 1
	}
	st.OpenID = openID
	if st.Holdings == nil {
		st.Holdings = map[string]uint64{}
	}
	if st.PunchHistory == nil {
		st.PunchHistory = []model.PunchRecord{}
	}
	if st.CreatedAt == "" {
		st.CreatedAt = time.Now().Format(time.RFC3339)
	}
	if st.PunchCapacity < model.FreePunchSlots {
		st.PunchCapacity = model.FreePunchSlots
	}
	if st.PunchCapacity > model.MaxPunchSlots {
		st.PunchCapacity = model.MaxPunchSlots
	}

	for i := range st.PunchHistory {
		st.PunchHistory[i].Active = st.Holdings[st.PunchHistory[i].CompanyID] > 0
	}

	seen := make(map[string]bool, len(st.Order))
	cleanOrder := make([]string, 0, len(st.Holdings))
	for _, id := range st.Order {
		if st.Holdings[id] > 0 && !seen[id] {
			seen[id] = true
			cleanOrder = append(cleanOrder, id)
		}
	}
	for _, rec := range st.PunchHistory {
		if st.Holdings[rec.CompanyID] > 0 && !seen[rec.CompanyID] {
			seen[rec.CompanyID] = true
			cleanOrder = append(cleanOrder, rec.CompanyID)
		}
	}
	st.Order = cleanOrder
}

func (s *LocalJSONStore) GetOrInit(openID string) (*model.UserState, error) {
	s.mu.RLock()
	p := s.filePath(openID)
	raw, err := os.ReadFile(p)
	s.mu.RUnlock()

	if err == nil {
		var st model.UserState
		if uErr := json.Unmarshal(raw, &st); uErr == nil && (st.OpenID != "" || st.UpdatedAt != "" || len(st.Holdings) > 0) {
			normalizeUserState(openID, &st)
			return &st, nil
		}
	}

	st := model.DefaultUserState(openID, time.Now().Format(time.RFC3339))
	if saveErr := s.Save(openID, st); saveErr != nil {
		return nil, saveErr
	}
	return st, nil
}

func (s *LocalJSONStore) Save(openID string, state *model.UserState) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	normalizeUserState(openID, state)
	state.UpdatedAt = time.Now().Format(time.RFC3339)

	data, err := json.MarshalIndent(state, "", "  ")
	if err != nil {
		return err
	}
	p := s.filePath(openID)
	tmp := p + ".tmp"
	if err := os.WriteFile(tmp, data, 0o644); err != nil {
		return err
	}
	return os.Rename(tmp, p)
}

func (s *LocalJSONStore) feedbacksFilePath() string {
	return filepath.Join(s.dataDir, "feedbacks.json")
}

// storedFeedback 用于本地 JSON 持久化，保留 openId 以便跨请求按用户隔离。
type storedFeedback struct {
	ID           uint64 `json:"id"`
	UserID       uint64 `json:"userId"`
	OpenID       string `json:"openId"`
	FeedbackDate string `json:"feedbackDate"`
	Category     string `json:"category"`
	Content      string `json:"content"`
	Status       string `json:"status"`
	ReplyContent string `json:"replyContent,omitempty"`
	RepliedAt    string `json:"repliedAt,omitempty"`
	ReplyReadAt  string `json:"replyReadAt,omitempty"`
	CreatedAt    string `json:"createdAt"`
}

func (sf storedFeedback) toModel() model.UserFeedback {
	return model.UserFeedback{
		ID:           sf.ID,
		UserID:       sf.UserID,
		OpenID:       sf.OpenID,
		FeedbackDate: sf.FeedbackDate,
		Category:     sf.Category,
		Content:      sf.Content,
		Status:       sf.Status,
		ReplyContent: sf.ReplyContent,
		RepliedAt:    sf.RepliedAt,
		ReplyReadAt:  sf.ReplyReadAt,
		CreatedAt:    sf.CreatedAt,
	}
}

func (s *LocalJSONStore) loadFeedbacksLocked() []storedFeedback {
	p := s.feedbacksFilePath()
	var list []storedFeedback
	if raw, err := os.ReadFile(p); err == nil {
		_ = json.Unmarshal(raw, &list)
	}
	return list
}

func (s *LocalJSONStore) saveFeedbacksLocked(list []storedFeedback) error {
	data, err := json.MarshalIndent(list, "", "  ")
	if err != nil {
		return err
	}
	p := s.feedbacksFilePath()
	tmp := p + ".tmp"
	if err := os.WriteFile(tmp, data, 0o644); err != nil {
		return err
	}
	return os.Rename(tmp, p)
}

// CreateFeedback 写入一条用户反馈，同一 openID 每个自然日最多 1 条。
func (s *LocalJSONStore) CreateFeedback(openID string, fb *model.UserFeedback) (*model.UserFeedback, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	list := s.loadFeedbacksLocked()

	now := time.Now()
	dateStr := fb.FeedbackDate
	if dateStr == "" {
		dateStr = now.Format("2006-01-02")
	}

	var maxID uint64
	for _, item := range list {
		if item.ID > maxID {
			maxID = item.ID
		}
		if (item.OpenID == openID || (item.OpenID == "" && item.UserID == fb.UserID)) && item.FeedbackDate == dateStr {
			return nil, ErrDailyFeedbackLimit
		}
	}

	status := fb.Status
	if status == "" {
		status = model.FeedbackStatusPending
	}
	createdAt := fb.CreatedAt
	if createdAt == "" {
		createdAt = now.Format(time.RFC3339)
	}

	created := storedFeedback{
		ID:           maxID + 1,
		UserID:       fb.UserID,
		OpenID:       openID,
		FeedbackDate: dateStr,
		Category:     fb.Category,
		Content:      fb.Content,
		Status:       status,
		CreatedAt:    createdAt,
	}

	list = append(list, created)
	if err := s.saveFeedbacksLocked(list); err != nil {
		return nil, err
	}
	res := created.toModel()
	return &res, nil
}

// ListUserFeedbacks 按 ID 倒序返回指定用户提交的全部反馈。
func (s *LocalJSONStore) ListUserFeedbacks(openID string) ([]model.UserFeedback, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	list := s.loadFeedbacksLocked()
	out := make([]model.UserFeedback, 0)
	for i := len(list) - 1; i >= 0; i-- {
		if list[i].OpenID == openID {
			out = append(out, list[i].toModel())
		}
	}
	return out, nil
}

// MarkFeedbackRepliesRead 将指定用户所有已回复且未读的反馈标为已读。
func (s *LocalJSONStore) MarkFeedbackRepliesRead(openID string) (int, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	list := s.loadFeedbacksLocked()
	now := time.Now().Format(time.RFC3339)
	updated := 0
	for i := range list {
		if list[i].OpenID == openID && list[i].ReplyContent != "" && list[i].ReplyReadAt == "" {
			list[i].ReplyReadAt = now
			updated++
		}
	}
	if updated > 0 {
		if err := s.saveFeedbacksLocked(list); err != nil {
			return 0, err
		}
	}
	return updated, nil
}

// ListAllFeedbacks 供开发者查看全部用户反馈（statusFilter 支持 all / pending / replied）。
func (s *LocalJSONStore) ListAllFeedbacks(statusFilter string) ([]model.UserFeedback, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	list := s.loadFeedbacksLocked()
	out := make([]model.UserFeedback, 0, len(list))
	for i := len(list) - 1; i >= 0; i-- {
		item := list[i]
		switch statusFilter {
		case "pending":
			if item.ReplyContent != "" {
				continue
			}
		case "replied":
			if item.ReplyContent == "" {
				continue
			}
		}
		out = append(out, item.toModel())
	}
	return out, nil
}

// ReplyFeedback 开发者回复指定反馈并更新状态，同时重置 replyReadAt 让用户收到未读提醒。
func (s *LocalJSONStore) ReplyFeedback(id uint64, replyContent, status string) (*model.UserFeedback, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	list := s.loadFeedbacksLocked()
	now := time.Now().Format(time.RFC3339)
	for i := range list {
		if list[i].ID == id {
			list[i].ReplyContent = replyContent
			list[i].RepliedAt = now
			list[i].ReplyReadAt = ""
			if status != "" {
				list[i].Status = status
			}
			if err := s.saveFeedbacksLocked(list); err != nil {
				return nil, err
			}
			res := list[i].toModel()
			return &res, nil
		}
	}
	return nil, ErrFeedbackNotFound
}

func (s *LocalJSONStore) fxRatesFilePath() string {
	return filepath.Join(s.dataDir, "fx_rates.json")
}

func (s *LocalJSONStore) GetFXRates() ([]model.FXRate, error) {
	s.mu.RLock()
	p := s.fxRatesFilePath()
	raw, err := os.ReadFile(p)
	s.mu.RUnlock()

	if err == nil {
		var list []model.FXRate
		if uErr := json.Unmarshal(raw, &list); uErr == nil && len(list) > 0 {
			return list, nil
		}
	}
	return model.DefaultFXRates(), nil
}

func (s *LocalJSONStore) SaveFXRates(rates []model.FXRate) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	data, err := json.MarshalIndent(rates, "", "  ")
	if err != nil {
		return err
	}
	p := s.fxRatesFilePath()
	tmp := p + ".tmp"
	if err := os.WriteFile(tmp, data, 0o644); err != nil {
		return err
	}
	return os.Rename(tmp, p)
}

func (s *LocalJSONStore) companiesFilePath() string {
	return filepath.Join(s.dataDir, "companies.json")
}

func (s *LocalJSONStore) GetCompanies() ([]model.Company, error) {
	s.mu.RLock()
	p := s.companiesFilePath()
	raw, err := os.ReadFile(p)
	s.mu.RUnlock()

	if err == nil {
		var list []model.Company
		if uErr := json.Unmarshal(raw, &list); uErr == nil && len(list) > 0 {
			for i := range list {
				if list[i].SectorName == "" {
					list[i].SectorName = list[i].Sector.Name()
				}
				if list[i].SubSectorName == "" {
					list[i].SubSectorName = list[i].SubSector.Name()
				}
			}
			return list, nil
		}
	}
	return model.DefaultCompanies(), nil
}

func (s *LocalJSONStore) SaveCompanies(companies []model.Company) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	data, err := json.MarshalIndent(companies, "", "  ")
	if err != nil {
		return err
	}
	p := s.companiesFilePath()
	tmp := p + ".tmp"
	if err := os.WriteFile(tmp, data, 0o644); err != nil {
		return err
	}
	return os.Rename(tmp, p)
}


func (s *LocalJSONStore) eventsFilePath() string {
	return filepath.Join(s.dataDir, "company_events.json")
}

func (s *LocalJSONStore) GetCompanyEvents() ([]model.CompanyEvent, error) {
	s.mu.RLock()
	p := s.eventsFilePath()
	raw, err := os.ReadFile(p)
	s.mu.RUnlock()

	if err == nil {
		var list []model.CompanyEvent
		if uErr := json.Unmarshal(raw, &list); uErr == nil && len(list) > 0 {
			return list, nil
		}
	}
	return model.DefaultCompanyEvents(), nil
}

func (s *LocalJSONStore) SaveCompanyEvents(events []model.CompanyEvent) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	data, err := json.MarshalIndent(events, "", "  ")
	if err != nil {
		return err
	}
	p := s.eventsFilePath()
	tmp := p + ".tmp"
	if err := os.WriteFile(tmp, data, 0o644); err != nil {
		return err
	}
	return os.Rename(tmp, p)
}
