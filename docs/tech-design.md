# OAKTREE CLUB · 技术方案

## 技术栈与约定
- **前端**：Taro 4 + React 18 + TS（H5 + 微信小程序，`dist/weapp` ~472 KB）。
- **后端**：Go 标准库 `net/http` + `go-sql-driver/mysql` + Docker，部署至微信云托管（`callContainer` 注入 `X-WX-OPENID`）。
- **存储**：配置 `MYSQL_DSN` 自动启用 `MySQLStore`（`//go:embed` 启动自动迁移 `001`–`009` + 空库幂等种子）；未配置回退 `LocalJSONStore`（`backend/data/`）。
- **契约**：全站纯 `GET / POST`；鉴权仅从 `context` 取 OpenID（`APP_ENV=prod` 关闭 `X-Dev-OpenID`）；金额/汇率一律 `DECIMAL`，穿透汇总用 `math/big.Rat`。

## 目录结构
- `frontend/src/`：`styles/bento-oak.css`、`domain/`（`calculator/catalog/types`）、`platform/`（`request/svgDataUri/haptic`）、`store/GroupContext.tsx`、`components/`（`PixelCowIcon/PunchCardBanner/FactorySheet`）、`views/`（`HomeView/TimelineView`）、`pages/index/index.tsx`。
- `backend/`：`cmd/{server,cron}`、`internal/{config,handler,middleware,domain/summary,jobs,store}`、`sql/`（`000`–`009` DDL + `seeds/dev_seed.sql`）。

## API 清单

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/v1/health` | 健康检查 |
| GET | `/api/v1/companies` | 21 家严选 A 股名录 + 汇率（`?q=`/`?sector=`/`?limit=`） |
| GET | `/api/v1/bootstrap` | 用户状态（20 孔容量、持仓、打孔记录） |
| GET | `/api/v1/holdings/summary` | 单公司穿透 + 集团 CNY 汇总（仅聚合 `shares > 0`） |
| POST | `/api/v1/punches` | 永久打孔（20 孔封顶） |
| POST | `/api/v1/holdings/shares` | 调整股数（`>= 0`，`0` 为清仓留席） |
| GET / POST | `/api/v1/feedbacks` | 拉取历史反馈与回信 / 提交反馈（每日 1 条，超限 `429`） |
| POST | `/api/v1/feedbacks/read` | 标记未读回信已读 |
| GET | `/api/v1/events` | 在持公司近 14 天已发布法定电报（`?days=1..14`） |
| GET / POST | `/api/v1/admin/feedbacks*` & `/admin/feedbacks` | 开发者回信接口（`X-Admin-Token`）与内置工作台 |
| POST | `/api/v1/admin/cron/run` | 定时任务触发器（`sync_company_ttm`/`sync_fx_rates`/`scrape_company_events`） |

## 数据表（`backend/sql/`）
`companies`（原币 TTM + ROIC/ROE）、`fx_rates`、`users`（`punch_capacity` 默认/上限 20）、`user_holdings`、`user_punches`（Append-Only）、`user_feedbacks`、`company_events`（`draft`→`published`）、`schema_migrations`。

## 小程序硬红线
仅用 `@tarojs/components`；零内联 `<svg>`（走 `svgToDataUri` + `<Image>`）；`:root, page` 双声明；零裸子伪类；`<ScrollView>` 零左右 padding（放内层 `<View>`）。
