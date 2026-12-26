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

// CreateFeedback 写入一条用户反馈，同一 openID 每个自然日最多 1 条。
func (s *LocalJSONStore) CreateFeedback(openID string, fb *model.UserFeedback) (*model.UserFeedback, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	p := s.feedbacksFilePath()
	var list []model.UserFeedback
	if raw, err := os.ReadFile(p); err == nil {
		_ = json.Unmarshal(raw, &list)
	}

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

	created := *fb
	created.ID = maxID + 1
	created.OpenID = openID
	created.FeedbackDate = dateStr
	if created.Status == "" {
		created.Status = model.FeedbackStatusPending
	}
	if created.CreatedAt == "" {
		created.CreatedAt = now.Format(time.RFC3339)
	}

	list = append(list, created)
	data, err := json.MarshalIndent(list, "", "  ")
	if err != nil {
		return nil, err
	}
	tmp := p + ".tmp"
	if err := os.WriteFile(tmp, data, 0o644); err != nil {
		return nil, err
	}
	if err := os.Rename(tmp, p); err != nil {
		return nil, err
	}
	return &created, nil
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
