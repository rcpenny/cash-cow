package store

import (
	"errors"

	"cashcow-backend/internal/model"
)

// ErrDailyFeedbackLimit 表示同一用户在同一自然日内已提交过反馈
var ErrDailyFeedbackLimit = errors.New("daily feedback limit reached")

// Store 抽象存储接口：本地开发使用 LocalJSONStore，上云切换 MySQL 8.0 实现
type Store interface {
	GetOrInit(openID string) (*model.UserState, error)
	Save(openID string, state *model.UserState) error
	CreateFeedback(openID string, fb *model.UserFeedback) (*model.UserFeedback, error)
	GetFXRates() ([]model.FXRate, error)
	SaveFXRates(rates []model.FXRate) error
	GetCompanies() ([]model.Company, error)
	SaveCompanies(companies []model.Company) error
	GetCompanyEvents() ([]model.CompanyEvent, error)
	SaveCompanyEvents(events []model.CompanyEvent) error
}
