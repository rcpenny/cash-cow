# OAKTREE CLUB · 技术方案

> 技术选型、工程结构、接口与数据表的唯一出处。排期见 [whats-next.md](./whats-next.md)。

---

## 一、技术栈与架构约定

| 层级 | 选型 | 说明 |
| --- | --- | --- |
| 前端 | Taro 4 + React 18 + TS | 一份代码输出 H5 与微信小程序（`dist/weapp` 约 471 KB，远低于 2MB 限制） |
| 后端 | Go 标准库 `net/http` + `go-sql-driver/mysql` + Docker | 静态编译轻量镜像、冷启动快 |
| 部署 | 微信云托管 | 免域名 ICP 备案，`callContainer` 自动注入 `X-WX-OPENID` |
| 数据库 | MySQL 8.0（Serverless） | 金额一律 `DECIMAL`，`//go:embed` 启动自动迁移（`001`–`008`） |

1. **鉴权隔离**：业务只从 `context` 取 OpenID；本地用 `X-Dev-OpenID` 模拟，`APP_ENV=prod` 自动关闭 dev 回退。
2. **纯 `GET / POST`**：全站 REST JSON 接口仅使用 `GET` 与 `POST`，不绑定云托管 SDK。
3. **双模存储**：配置 `MYSQL_DSN`（或云托管 `MYSQL_*` 环境变量）自动启用 `MySQLStore`（含 `schema_migrations` 自动迁移与空库幂等种子）；未配置自动回退 `LocalJSONStore`（写入 `backend/data/`）。

---

## 二、工程结构

- **前端 `frontend/src/`**：
  - `styles/`：`bento-oak.css`（三原色橡木棉纸视觉 Token 与组件样式）
  - `domain/`：`calculator.ts`、`catalog.ts`、`types.ts`
  - `platform/`：`request.ts`（`callContainer` + 本地 HTTP 适配）、`svgDataUri.ts`（零依赖 Base64 SVG 编码）、`haptic.ts`
  - `store/`：`GroupContext.tsx`
  - `components/`：`PixelCowIcon.tsx`（21 家原创套色木刻徽标）、`PunchCardBanner.tsx`（20 孔物理硬卡弹层）、`FactorySheet.tsx`（去重后的单公司档案，第 3 格展示 ROIC/ROE / 名录搜索 / 许愿与说明抽屉）
  - `views/`：`HomeView.tsx`（总部：顶层并排双卡 + 实物产出实业网格 + 0 持仓 1 秒体验卡 + 页脚橡果）、`TimelineView.tsx`（电报）
  - `pages/index/index.tsx`：极简 2 Tab 油墨黑浮空 Dock（`总部` · `电报`，纯白激活态 + 棉纸渐变安全区底托）与离线重试条
- **后端 `backend/`**：
  - `cmd/server`（HTTP 服务 + 定时任务 HTTP 触发器）、`cmd/cron`（CLI 定时任务）
  - `internal/config/`、`internal/handler/`、`internal/middleware/`、`internal/domain/summary/`（`big.Rat` 穿透汇总）、`internal/jobs/`、`internal/store/`（`Store` 接口 + `LocalJSONStore` + `MySQLStore`）
  - `sql/`：`000`–`008` DDL、`embed.go`（`//go:embed`）、`seeds/dev_seed.sql`

---

## 三、接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/v1/health` | 健康检查 |
| GET | `/api/v1/companies` | 严选 21 家核心 A 股名录 + 汇率（支持 `?q=` / `?sector=` / `?limit=` 与 `total`） |
| GET | `/api/v1/bootstrap` | 用户状态（打孔上限 20、持仓、打孔记录） |
| GET | `/api/v1/holdings/summary` | 单公司原币穿透 + 集团 CNY 汇总（仅聚合 `shares > 0`） |
| POST | `/api/v1/punches` | 为新公司安静打孔（永久席位，20 孔默认全开放、封顶 20 家） |
| POST | `/api/v1/holdings/shares` | 调整已打孔公司持股数（`>= 0`；`0` 清仓留席，免耗孔） |
| POST | `/api/v1/feedbacks` | 许愿与反馈（每人每日 1 条，超限 `429`） |
| GET | `/api/v1/feedbacks` | 当前用户历史反馈与开发者回信（含 `unreadReplyCount`） |
| POST | `/api/v1/feedbacks/read` | 将当前用户未读回信标为已读 |
| GET | `/api/v1/admin/feedbacks` | 开发者拉取全部反馈（`X-Admin-Token` 鉴权） |
| POST | `/api/v1/admin/feedbacks/reply` | 开发者回复反馈并更新状态（`X-Admin-Token` 鉴权） |
| GET | `/admin/feedbacks` | 内置单页开发者许愿回信工作台 |
| GET | `/api/v1/events` | 持仓公司（`shares > 0`）近 14 天已发布法定大事电报（`?days=1..14`，含个人测算） |
| POST | `/api/v1/admin/cron/run` | 云托管定时触发器入口（`X-Admin-Token` 鉴权，`{"job":"..."}`） |

---

## 四、数据表与定时任务

DDL 见 `backend/sql/`（`001`–`008` 启动自动迁移，金额与汇率一律 `DECIMAL`，股数 `BIGINT UNSIGNED`）：

| 表 | 层 | 要点 |
| --- | --- | --- |
| `companies` | 公共 | 原币 TTM 缓存，`ttm_owner_earnings` 为生成列，金融业毛利率 / FCF 为 `NULL` |
| `fx_rates` | 公共 | 外币兑 CNY 最新汇率 |
| `users` | 用户 | `user_id` 自增，`openid` / `unionid` 唯一，`punch_capacity`（默认 20，上限 20） |
| `user_holdings` | 用户 | `(user_id, company_id)` 主键，`shares >= 0` |
| `user_punches` | 用户 | 永久打孔席位，Append-Only，`(user_id, company_id)` 唯一 |
| `user_feedbacks` | 用户 | Append-Only，`(user_id, feedback_date)` 唯一，含回信与已读字段 |
| `company_events` | 公共 | 严选公司法定大事电报（`capital`/`product`/`mgmt`，`draft`→`published` 人工审核） |
| `schema_migrations` | 系统 | 自动迁移版本记录表 |

**每日定时任务（`backend/cmd/cron` & `/api/v1/admin/cron/run`）**：`sync_company_ttm`（刷新总股本与 TTM 财报）、`sync_fx_rates`（刷新汇率）、`scrape_company_events`（抓法定公告生成 `draft` 草稿待人工审核）。

---

## 五、小程序红线

- 只用 `@tarojs/components`；微信专属能力收口在 `platform/`。
- 零内联 `<svg>`：全部矢量图标走 `svgToDataUri` + `<Image mode="scaleToFill" />`，内联尺寸用大写 `PX`。
- WXSS 根变量同时声明 `:root, page`；禁止裸子伪类选择器（`:first-child` / `:last-child` / `:nth-child`）；环境变量在 `frontend/config/index.ts` 的 `defineConstants` 显式注入。
