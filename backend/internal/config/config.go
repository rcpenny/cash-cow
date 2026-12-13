package config

import "os"

type Config struct {
	Port                 string
	DataDir              string
	DevOpenID            string
	AllowDevAuth         bool
	AllowMockPay         bool
	WxPayVerifySignature bool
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
	isProd := os.Getenv("ENV") == "production"
	allowDev := !isProd

	allowMockPay := !isProd
	if v := os.Getenv("ALLOW_MOCK_PAY"); v != "" && !isProd {
		allowMockPay = v == "true" || v == "1"
	}

	verifySig := isProd
	if v := os.Getenv("WXPAY_VERIFY_SIGNATURE"); v != "" {
		verifySig = v == "true" || v == "1"
	}

	return Config{
		Port:                 port,
		DataDir:              dataDir,
		DevOpenID:            devOpenID,
		AllowDevAuth:         allowDev,
		AllowMockPay:         allowMockPay,
		WxPayVerifySignature: verifySig,
	}
}
