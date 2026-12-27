package main

import (
	"log"
	"net/http"
	"os"

	"cashcow-backend/internal/config"
	"cashcow-backend/internal/handler"
	"cashcow-backend/internal/middleware"
	"cashcow-backend/internal/store"
)

func main() {
	cfg := config.Load()

	st, err := store.NewLocalJSONStore(cfg.DataDir)
	if err != nil {
		log.Fatalf("init local store failed: %v", err)
	}

	api := handler.NewAPI(st)
	api.SetAdminToken(cfg.AdminToken)
	mux := http.NewServeMux()
	// 健康检查
	mux.HandleFunc("GET /api/v1/health", api.Health)
	// 获取严选现金牛名录与最新汇率
	mux.HandleFunc("GET /api/v1/companies", api.ListCompanies)
	// 获取当前用户完整状态（打孔容量、持仓、顺序、打孔记录）
	mux.HandleFunc("GET /api/v1/bootstrap", api.Bootstrap)
	// 获取单公司原币穿透与集团 CNY 汇总指标
	mux.HandleFunc("GET /api/v1/holdings/summary", api.GetHoldingsSummary)
	// 为新公司打孔（永久席位，不绑定股数，上限 20 家）
	mux.HandleFunc("POST /api/v1/punches", api.PunchCompany)
	// 调整已打孔公司的持股数（>= 0；0 表示清仓保留记录，不耗孔）
	mux.HandleFunc("POST /api/v1/holdings/shares", api.UpdateShares)
	// 保存展柜在持公司的拖拽排序
	mux.HandleFunc("POST /api/v1/holdings/order", api.ReorderHoldings)
	// 购买打孔卡扩容包（每批 +4 孔，封顶 20 孔）
	mux.HandleFunc("POST /api/v1/orders/punch-pack", api.BuyPunchPack)
	// 提交用户许愿与反馈（每人每个自然日最多 1 条）
	mux.HandleFunc("POST /api/v1/feedbacks", api.CreateFeedback)
	// 获取当前用户的历史许愿与开发者回信（含未读回信数）
	mux.HandleFunc("GET /api/v1/feedbacks", api.ListMyFeedbacks)
	// 将当前用户所有未读回信标为已读
	mux.HandleFunc("POST /api/v1/feedbacks/read", api.MarkFeedbacksRead)
	// 开发者拉取全部用户反馈（需 X-Admin-Token 鉴权）
	mux.HandleFunc("GET /api/v1/admin/feedbacks", api.AdminListFeedbacks)
	// 开发者回复指定反馈并更新状态（需 X-Admin-Token 鉴权）
	mux.HandleFunc("POST /api/v1/admin/feedbacks/reply", api.AdminReplyFeedback)
	// 开发者许愿回信工作台（内置单页 HTML）
	mux.HandleFunc("GET /admin/feedbacks", api.AdminFeedbackPage)
	// 获取当前用户持仓公司（shares > 0）的已发布经营动态（集团电报）
	mux.HandleFunc("GET /api/v1/events", api.ListEvents)

	root := middleware.CORS(middleware.Auth(cfg.AllowDevAuth, cfg.DevOpenID)(mux))

	bindHost := os.Getenv("BIND_HOST")
	addr := bindHost + ":" + cfg.Port
	log.Printf("🐄 CASH COW Go backend listening on http://%s (dataDir=%s)", addr, cfg.DataDir)
	if err := http.ListenAndServe(addr, root); err != nil {
		log.Fatalf("server error: %v", err)
	}
}
