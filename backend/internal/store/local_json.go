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
	mu      sync.Mutex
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

func (s *LocalJSONStore) ordersPath() string {
	return filepath.Join(s.dataDir, "_punch_orders.json")
}

func (s *LocalJSONStore) writeAtomic(path string, v any) error {
	data, err := json.MarshalIndent(v, "", "  ")
	if err != nil {
		return err
	}
	tmp := path + ".tmp"
	if err := os.WriteFile(tmp, data, 0o644); err != nil {
		return err
	}
	return os.Rename(tmp, path)
}

// loadOrInitLocked requires s.mu to be held.
func (s *LocalJSONStore) loadOrInitLocked(openID string) (*model.UserGroupState, error) {
	p := s.filePath(openID)
	raw, err := os.ReadFile(p)
	if err == nil {
		var st model.UserGroupState
		if uErr := json.Unmarshal(raw, &st); uErr == nil && st.OpenID != "" {
			st.OpenID = openID
			model.NormalizeState(&st)
			return &st, nil
		}
	}

	st := model.EmptyUserState(openID, time.Now().UTC().Format(time.RFC3339))
	if saveErr := s.saveLocked(openID, st); saveErr != nil {
		return nil, saveErr
	}
	return st, nil
}

// saveLocked requires s.mu to be held.
func (s *LocalJSONStore) saveLocked(openID string, state *model.UserGroupState) error {
	state.OpenID = openID
	state.UpdatedAt = time.Now().UTC().Format(time.RFC3339)
	model.NormalizeState(state)
	return s.writeAtomic(s.filePath(openID), state)
}

// loadOrdersLocked requires s.mu to be held.
func (s *LocalJSONStore) loadOrdersLocked() (map[string]*model.PunchOrder, error) {
	p := s.ordersPath()
	raw, err := os.ReadFile(p)
	if err != nil {
		if os.IsNotExist(err) {
			return map[string]*model.PunchOrder{}, nil
		}
		return nil, err
	}
	var orders map[string]*model.PunchOrder
	if err := json.Unmarshal(raw, &orders); err != nil {
		return map[string]*model.PunchOrder{}, nil
	}
	if orders == nil {
		orders = map[string]*model.PunchOrder{}
	}
	return orders, nil
}

// saveOrdersLocked requires s.mu to be held.
func (s *LocalJSONStore) saveOrdersLocked(orders map[string]*model.PunchOrder) error {
	return s.writeAtomic(s.ordersPath(), orders)
}

func (s *LocalJSONStore) GetOrInit(openID string) (*model.UserGroupState, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	st, err := s.loadOrInitLocked(openID)
	if err != nil {
		return nil, err
	}
	return model.CloneUserState(st), nil
}

func (s *LocalJSONStore) Save(openID string, state *model.UserGroupState) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	return s.saveLocked(openID, state)
}

func (s *LocalJSONStore) UpdateUser(openID string, fn func(st *model.UserGroupState) error) (*model.UserGroupState, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	st, err := s.loadOrInitLocked(openID)
	if err != nil {
		return nil, err
	}
	if err := fn(st); err != nil {
		return nil, err
	}
	if err := s.saveLocked(openID, st); err != nil {
		return nil, err
	}
	return model.CloneUserState(st), nil
}

func (s *LocalJSONStore) Reset(openID string, mode string) (*model.UserGroupState, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	now := time.Now().UTC().Format(time.RFC3339)
	var st *model.UserGroupState
	if mode == "demo" {
		st = model.DefaultUserState(openID, now)
	} else {
		st = model.EmptyUserState(openID, now)
	}
	if err := s.saveLocked(openID, st); err != nil {
		return nil, err
	}
	return model.CloneUserState(st), nil
}

func (s *LocalJSONStore) CreateOrder(
	openID string,
	fn func(st *model.UserGroupState) (order *model.PunchOrder, markPaid bool, err error),
) (*model.PunchOrder, *model.UserGroupState, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	st, err := s.loadOrInitLocked(openID)
	if err != nil {
		return nil, nil, err
	}
	orders, err := s.loadOrdersLocked()
	if err != nil {
		return nil, nil, err
	}

	order, markPaid, err := fn(st)
	if err != nil {
		return nil, nil, err
	}

	orderCopy := *order
	orders[order.OutTradeNo] = &orderCopy

	if markPaid {
		st.PurchasedBatches += order.Batches
		if err := s.saveLocked(openID, st); err != nil {
			return nil, nil, err
		}
	}
	if err := s.saveOrdersLocked(orders); err != nil {
		return nil, nil, err
	}
	return &orderCopy, model.CloneUserState(st), nil
}

func (s *LocalJSONStore) ProcessWxPayWebhook(outTradeNo, wxTxID string, amountTotalFen int, paidAt string) (*model.PunchOrder, bool, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	orders, err := s.loadOrdersLocked()
	if err != nil {
		return nil, false, err
	}

	order, ok := orders[outTradeNo]
	if !ok {
		return nil, false, ErrOrderNotFound
	}

	// 幂等检查 1：订单已支付
	if order.Status == "paid" {
		cp := *order
		return &cp, true, nil
	}

	// 幂等检查 2：该 wx_tx_id 已被任意订单入账（模拟 wx_tx_id UNIQUE 索引）
	for _, existing := range orders {
		if existing.WxTxID != "" && existing.WxTxID == wxTxID {
			cp := *order
			return &cp, true, nil
		}
	}

	// 金额校验（单位：分）
	expectedFen := order.AmountCNY * 100
	if amountTotalFen != expectedFen {
		return nil, false, ErrAmountMismatch
	}

	// 更新订单并累加用户购买批次
	st, err := s.loadOrInitLocked(order.OpenID)
	if err != nil {
		return nil, false, err
	}

	order.Status = "paid"
	order.WxTxID = wxTxID
	order.PaidAt = paidAt
	st.PurchasedBatches += order.Batches

	if err := s.saveLocked(order.OpenID, st); err != nil {
		return nil, false, err
	}
	if err := s.saveOrdersLocked(orders); err != nil {
		return nil, false, err
	}

	cp := *order
	return &cp, false, nil
}
