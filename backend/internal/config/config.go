package config

import "os"

type Config struct {
	Port          string
	DataDir       string
	DevOpenID     string
	AllowDevAuth  bool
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
	allowDev := os.Getenv("ENV") != "production"
	return Config{
		Port:         port,
		DataDir:      dataDir,
		DevOpenID:    devOpenID,
		AllowDevAuth: allowDev,
	}
}
