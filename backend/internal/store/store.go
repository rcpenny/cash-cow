package store

import "cashcow-backend/internal/model"

// Store 抽象存储接口：本地开发使用 LocalJSONStore，上云切换 MySQL 8.0 实现
type Store interface {
	GetOrInit(openID string) (*model.UserState, error)
	Save(openID string, state *model.UserState) error
	Reset(openID string) (*model.UserState, error)
}
