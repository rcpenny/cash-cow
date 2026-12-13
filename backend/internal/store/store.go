package store

import (
	"errors"

	"cashcow-backend/internal/model"
)

var (
	ErrOrderNotFound  = errors.New("order not found")
	ErrAmountMismatch = errors.New("amount mismatch")
)

// Store 抽象存储接口：本地开发使用 LocalJSONStore，上云无缝切换 MySQL 8.0 实现
type Store interface {
	GetOrInit(openID string) (*model.UserGroupState, error)
	Save(openID string, state *model.UserGroupState) error
	UpdateUser(openID string, fn func(st *model.UserGroupState) error) (*model.UserGroupState, error)
	Reset(openID string, mode string) (*model.UserGroupState, error)

	// CreateOrder 在单用户锁/事务内创建卡槽买断订单；若 fn 返回 markPaid=true（本地 mock），则同步入账 purchasedBatches
	CreateOrder(openID string, fn func(st *model.UserGroupState) (order *model.PunchOrder, markPaid bool, err error)) (*model.PunchOrder, *model.UserGroupState, error)

	// ProcessWxPayWebhook 幂等处理微信支付异步回调：校验金额、按 wx_tx_id / status 去重并入账 purchasedBatches
	ProcessWxPayWebhook(outTradeNo, wxTxID string, amountTotalFen int, paidAt string) (*model.PunchOrder, bool, error)
}
