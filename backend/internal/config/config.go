package config

import (
	"fmt"
	"os"
	"strings"
)

type Config struct {
	Port         string
	DataDir      string
	MySQLDSN     string
	DevOpenID    string
	AllowDevAuth bool
	AdminToken   string
}

func Load() Config {
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	dataDir := os.Getenv("DATA_DIR")
	if dataDir == "" {
		dataDir = "./data"
	}
	devOpenID := os.Getenv("DEV_OPENID")
	if devOpenID == "" {
		devOpenID = "dev-openid-local"
	}

	envVal := strings.ToLower(strings.TrimSpace(os.Getenv("APP_ENV")))
	if envVal == "" {
		envVal = strings.ToLower(strings.TrimSpace(os.Getenv("ENV")))
	}
	isProd := envVal == "prod" || envVal == "production"
	allowDev := !isProd

	adminToken := os.Getenv("ADMIN_TOKEN")
	if adminToken == "" && allowDev {
		adminToken = "dev-admin-token"
	}

	mysqlDSN := strings.TrimSpace(os.Getenv("MYSQL_DSN"))
	if mysqlDSN == "" {
		// 兼容微信云托管 MySQL 标准环境变量（自动拼装 DSN）
		user := strings.TrimSpace(os.Getenv("MYSQL_USERNAME"))
		pass := os.Getenv("MYSQL_PASSWORD")
		addr := strings.TrimSpace(os.Getenv("MYSQL_ADDRESS"))
		dbName := strings.TrimSpace(os.Getenv("MYSQL_DATABASE"))
		if dbName == "" {
			dbName = "cash_cow"
		}
		if user != "" && addr != "" {
			mysqlDSN = fmt.Sprintf("%s:%s@tcp(%s)/%s?charset=utf8mb4&parseTime=true&loc=UTC&multiStatements=true",
				user, pass, addr, dbName)
		}
	}

	return Config{
		Port:         port,
		DataDir:      dataDir,
		MySQLDSN:     mysqlDSN,
		DevOpenID:    devOpenID,
		AllowDevAuth: allowDev,
		AdminToken:   adminToken,
	}
}
