# OAKTREE CLUB · 技术方案

> 技术选型、接口与数据表的唯一出处。排期见 [whats-next.md](./whats-next.md)。

---

## 一、技术栈

| 层级 | 选型 | 说明 |
| --- | --- | --- |
| 前端 | Taro 4 + React 18 + TS | 一份代码输出 H5 与微信小程序（`dist/weapp` 轻量打包，远低于 2MB 限制） |
| 后端 | Go 标准库 `net/http` + `go-sql-driver/mysql` + Docker | 静态编译 7.1 MB、冷启动快 |
| 部署 | 微信云托管 | 免域名 ICP 备案，`callContainer` 自动注入 `X-WX-OPENID` |
| 数据库 | MySQL 8.0（Serverless） | 金额一律 `DECIMAL`，`//go:embed` 启动自动迁移 |
| 静态资源 | 对象存储 + CDN（可选） | 后续字体（得意黑）与海报资源，避开 2MB 主包限制 |

```mermaid
flowchart LR
    MP["Taro 客户端 (H5 / 微信小程序)"] --> GW["云托管网关 (注入 X-WX-OPENID)"]
    GW --> GO["Go 服务 (MySQLStore / LocalJSONStore)"]
    GO --> DB["MySQL 8.0 (自动迁移 001–008)"]
```

## 二、架构约定

1. **鉴权中间件独立**：业务只从 `context` 取 OpenID；本地用 `X-Dev-OpenID` 模拟，`APP_ENV=prod`（或 `ENV=production`）自动关闭 dev 回退。
2. **只用 `GET` 和 `POST`**：全站 REST JSON 接口统一仅使用 `GET` 与 `POST`，不用 `PUT` / `PATCH` / `DELETE`，不绑定云托管 SDK。
3. **环境变量配置**：支持 `PORT`、`DATA_DIR`、`MYSQL_DSN`（或微信云托管标准 `MYSQL_USERNAME / MYSQL_PASSWORD / MYSQL_ADDRESS / MYSQL_DATABASE`）、`APP_ENV`、`ADMIN_TOKEN`、`BIND_HOST`。
4. **双模存储**：配置了 MySQL 环境变量自动启用 `MySQLStore`（含 `schema_migrations` 自动 DDL 迁移与空库幂等种子初始化）；未配置自动回退 `LocalJSONStore`（写入 `backend/data/`），本地开发零依赖。

## 三、工程结构

- **前端** `frontend/src/`：
  - `domain/`：`calculator.ts`、`catalog.ts`、`quotes.ts`（50 条巴芒语录）、`types.ts`
  - `platform/`：`request.ts`（`callContainer` + 本地 HTTP 适配）、`svgDataUri.ts`（无依赖 Base64 SVG 编码）、`haptic.ts`
  - `store/`：`GroupContext.tsx`
  - `components/`：`MacPrimitives.tsx`、`PixelCowIcon.tsx`（品牌色珐琅徽标）、`PunchCardBanner.tsx`、`CabinetGrid.tsx`、`FactorySheet.tsx`、`UnboxModal.tsx`
  - `views/`：`HomeView.tsx`（藏品）、`TimelineView.tsx`（电报）、`HqView.tsx`（总部）
- **后端** `backend/`：
  - `cmd/server`（HTTP 服务 + 定时任务 HTTP 触发器）、`cmd/cron`（CLI 定时任务）
  - `internal/config/`、`internal/handler/`、`internal/middleware/`、`internal/domain/summary/`（`big.Rat` 穿透汇总）、`internal/jobs/`、`internal/store/`（`Store` 接口 + `LocalJSONStore` + `MySQLStore`）
  - `sql/`：`000`–`008` DDL、`embed.go`（`//go:embed`）、`seeds/dev_seed.sql`

## 四、接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/v1/health` | 健康检查 |
| GET | `/api/v1/companies` | 严选 21 家核心 A 股名录 + 汇率（支持 `?q=` / `?sector=` / `?limit=` 与 `total`） |
| GET | `/api/v1/bootstrap` | 用户状态（打孔容量、持仓、顺序、打孔记录） |
| GET | `/api/v1/holdings/summary` | 单公司原币穿透 + 集团 CNY 汇总（仅聚合 `shares > 0`） |
| POST | `/api/v1/punches` | 为新公司打孔（永久席位，不绑定股数，上限 20 家） |
| POST | `/api/v1/holdings/shares` | 调整已打孔公司持股数（`>= 0`；`0` 清仓保留记录，免耗孔） |
| POST | `/api/v1/holdings/order` | 保存展柜在持公司拖拽排序 |
| POST | `/api/v1/orders/punch-pack` | 扩容买断（每批 +4 孔，封顶 20 孔） |
| POST | `/api/v1/feedbacks` | 许愿与反馈（每人每日 1 条，超限 `429`） |
| GET | `/api/v1/feedbacks` | 当前用户历史反馈与开发者回信（含 `unreadReplyCount`） |
| POST | `/api/v1/feedbacks/read` | 将当前用户未读回信标为已读 |
| GET | `/api/v1/admin/feedbacks` | 开发者拉取全部反馈（`X-Admin-Token` 鉴权） |
| POST | `/api/v1/admin/feedbacks/reply` | 开发者回复反馈并更新状态（`X-Admin-Token` 鉴权） |
| GET | `/admin/feedbacks` | 内置 Snow White 单页开发者许愿回信工作台 |
| GET | `/api/v1/events` | 持仓公司（`shares > 0`）最近 14 天内已发布经营电报（支持 `?days=1..14`，含个人落袋/增厚测算） |
| POST | `/api/v1/admin/cron/run` | 云托管定时触发器入口（`X-Admin-Token` 鉴权，`{"job":"..."}`） |

## 五、数据表

DDL 见 `backend/sql/`（`001`–`008` 由 `MySQLStore` 启动自动迁移，记录在 `schema_migrations`）。

| 表 | 层 | 要点 |
| --- | --- | --- |
| `companies` | 公共 | 原币 TTM 缓存，`ttm_owner_earnings` 为生成列，金融业毛利率 / FCF 为 `NULL` |
| `fx_rates` | 公共 | 外币兑 CNY 最新汇率 |
| `users` | 用户 | `user_id` 自增，`openid` / `unionid` 唯一，`punch_capacity`（默认 4，上限 20） |
| `user_holdings` | 用户 | `(user_id, company_id)` 主键，`shares >= 0`，含 `sort_order` 拖拽排序序号 |
| `user_feedbacks` | 用户 | Append-Only，`(user_id, feedback_date)` 唯一，含回信与已读字段 |
| `user_punches` | 用户 | 永久打孔席位，Append-Only，`(user_id, company_id)` 唯一 |
| `company_events` | 公共 | 严选公司经营电报（`capital`/`product`/`mgmt`，`draft`→`published` 人工审核） |
| `schema_migrations` | 系统 | 自动迁移版本记录表 |

- **精度**：金额与汇率用 `DECIMAL`，股数用 `BIGINT UNSIGNED`，禁用浮点。
- **多币种**：公司按原币存储，集团汇总时按 `fx_rates` 折算 CNY。

## 六、定时任务（`backend/cmd/cron` & `/api/v1/admin/cron/run`）

| 任务 | 状态 | 频率 | 职责 |
| --- | --- | --- | --- |
| `sync_company_ttm` | 已实现 | 每日 | 刷新总股本与 TTM 财报，更新 `ttm_updated_quarter` 与 `dev_seed.sql` |
| `sync_fx_rates` | 已实现 | 每日 | 拉取外币兑 CNY 汇率 |
| `scrape_company_events` | 已实现 | 每日 | 公司事件搜刮器：拉取公开公告，按 3 条话术铁律生成 `draft` 草稿待人工审核 |

## 七、小程序注意事项

- 只用 `@tarojs/components`；微信专属能力收口在 `platform/`。
- 小程序 WXML 不支持内联 `<svg>`：所有矢量图标（品牌色徽标、底栏 3 Tab 图标）已统一走 `svgToDataUri` + `<Image mode="scaleToFill" />`，且内联尺寸用大写 `PX` 避免 Taro H5 0.5× 缩放。
- WXSS 根变量必须同时声明 `:root, page`；禁止裸伪类子选择器（如 `> :last-child`）；环境变量须在 `frontend/config/index.ts` 的 `defineConstants` 中显式注入。
