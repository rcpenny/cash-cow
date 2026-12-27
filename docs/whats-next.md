# OAKTREE CLUB · What's Next

> 路线图与近期优先级唯一出处。现状见 [tech-design.md](./tech-design.md)。

---

## 一、近期优先级

1. [x] **全链路验收与打磨**：完成现有 API、前端交互与 UI 细节验收及修复。
2. [x] **文档与代码清理**：基于最新状态整理 `.md` 文档，清理已废弃的旧 UI 代码（`PunchCompanyIcon`、`PuncherIcon`、`__omaha_vault__` 等）。
3. [x] **「动态」Tab 全栈落地**：`007_company_events.sql`、`GET /api/v1/events`（仅看 `shares > 0` 持仓、含个人分红/回购测算）及整屏 `MacTerminal` 集团经营电报流（已接入美的+茅台 11–12 月真实动态）。
4. [x] **用户许愿回信**：已完成原表回信字段、用户回信箱（`DISK 02` 未读红点 + `MacTerminal` 回信流）及 Go 内置 `/admin/feedbacks` 开发者回信工作台。
5. [x] **`scrape_company_events` 定时抓草稿脚本**：已接入 `backend/cmd/cron`（CNINFO 公开公告过滤 + 可选 LLM 3 条话术铁律润色 + 幂等落 `draft` 草稿）。

---

## 二、后续规划

- [ ] **MySQL 持久化与云托管部署**：补 `MySQLStore`，打通微信云托管 `callContainer`。
- [ ] **商业化支付接入**：新增 `punch_orders` 支付流水表，接入微信支付 v3 统一下单与 `wx_tx_id` 幂等回调。
- [ ] **小程序真机验收**：替换内联 SVG，在微信开发者工具完成真机测试。
- [ ] **v1.1 核心七席（七圣徒 / Sainted Seven）**：致敬巴菲特 1988/1989 股东信，在 20 孔卡匣体系内支持标记 ≤7 家核心重仓公司入席金槽、总部 `ALL / SAINTED 7` 切换与核心现金流/分红贡献度进度条、《我的七圣徒》电报晒单卡及第 8 席 `+1` 彩蛋。
