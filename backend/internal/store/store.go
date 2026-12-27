package store

import (
	"errors"
	"fmt"

	"cashcow-backend/internal/model"
)

// ErrDailyFeedbackLimit 表示同一用户在同一自然日内已提交过反馈
var ErrDailyFeedbackLimit = errors.New("daily feedback limit reached")

// ErrFeedbackNotFound 表示指定 ID 的反馈不存在
var ErrFeedbackNotFound = errors.New("feedback not found")

// Open initializes either MySQLStore (when mysqlDSN is non-empty) or LocalJSONStore.
// It returns the store, its canonical mode ("mysql" or "local-json"), and a cleanup function.
func Open(mysqlDSN, dataDir string) (Store, string, func(), error) {
	if mysqlDSN != "" {
		ms, err := NewMySQLStore(mysqlDSN)
		if err != nil {
			return nil, "", nil, fmt.Errorf("init mysql store failed: %w", err)
		}
		return ms, "mysql", func() { _ = ms.Close() }, nil
	}
	ls, err := NewLocalJSONStore(dataDir)
	if err != nil {
		return nil, "", nil, fmt.Errorf("init local store failed: %w", err)
	}
	return ls, "local-json", func() {}, nil
}

// Store 抽象存储接口：本地开发使用 LocalJSONStore，上云切换 MySQL 8.0 实现
type Store interface {
	GetOrInit(openID string) (*model.UserState, error)
	Save(openID string, state *model.UserState) error
	CreateFeedback(openID string, fb *model.UserFeedback) (*model.UserFeedback, error)
	ListUserFeedbacks(openID string) ([]model.UserFeedback, error)
	MarkFeedbackRepliesRead(openID string) (int, error)
	ListAllFeedbacks(statusFilter string) ([]model.UserFeedback, error)
	ReplyFeedback(id uint64, replyContent, status string) (*model.UserFeedback, error)
	GetFXRates() ([]model.FXRate, error)
	SaveFXRates(rates []model.FXRate) error
	GetCompanies() ([]model.Company, error)
	SaveCompanies(companies []model.Company) error
	GetCompanyEvents() ([]model.CompanyEvent, error)
	SaveCompanyEvents(events []model.CompanyEvent) error
}
