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

func (s *LocalJSONStore) GetOrInit(openID string) (*model.UserGroupState, error) {
	s.mu.RLock()
	p := s.filePath(openID)
	raw, err := os.ReadFile(p)
	s.mu.RUnlock()

	if err == nil {
		var st model.UserGroupState
		if uErr := json.Unmarshal(raw, &st); uErr == nil && (st.OpenID != "" || st.UpdatedAt != "" || len(st.Holdings) > 0) {
			st.OpenID = openID
			if st.Holdings == nil {
				st.Holdings = map[string]int64{}
			}
			if st.AwayMap == nil {
				st.AwayMap = map[string]model.TripState{}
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

func (s *LocalJSONStore) Save(openID string, state *model.UserGroupState) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	state.OpenID = openID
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

func (s *LocalJSONStore) Reset(openID string) (*model.UserGroupState, error) {
	st := model.DefaultUserState(openID, time.Now().Format(time.RFC3339))
	if err := s.Save(openID, st); err != nil {
		return nil, err
	}
	return st, nil
}
