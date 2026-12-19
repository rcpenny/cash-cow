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

func (s *LocalJSONStore) GetOrInit(openID string) (*model.UserState, error) {
	s.mu.RLock()
	p := s.filePath(openID)
	raw, err := os.ReadFile(p)
	s.mu.RUnlock()

	if err == nil {
		var st model.UserState
		if uErr := json.Unmarshal(raw, &st); uErr == nil && (st.OpenID != "" || st.UpdatedAt != "" || len(st.Holdings) > 0) {
			if st.UserID == 0 {
				st.UserID = 1
			}
			st.OpenID = openID
			if st.Holdings == nil {
				st.Holdings = map[string]uint64{}
			}
			if st.CreatedAt == "" {
				st.CreatedAt = time.Now().Format(time.RFC3339)
			}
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

	if state.UserID == 0 {
		state.UserID = 1
	}
	state.OpenID = openID
	if state.Holdings == nil {
		state.Holdings = map[string]uint64{}
	}
	now := time.Now().Format(time.RFC3339)
	if state.CreatedAt == "" {
		state.CreatedAt = now
	}
	state.UpdatedAt = now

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

func (s *LocalJSONStore) Reset(openID string) (*model.UserState, error) {
	st := model.DefaultUserState(openID, time.Now().Format(time.RFC3339))
	if err := s.Save(openID, st); err != nil {
		return nil, err
	}
	return st, nil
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
