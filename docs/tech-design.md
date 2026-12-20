# CASH COW · 技术方案

> 技术选型、接口与数据表的唯一出处。排期见 [whats-next.md](./whats-next.md)。

---

## 一、技术栈

| 层级 | 选型 | 说明 |
| --- | --- | --- |
| 前端 | Taro 4 + React 18 + TS | 一份代码输出 H5 与微信小程序 |
| 后端 | Go 标准库 `net/http` + Docker | 零外部依赖、冷启动快 |
| 部署 | 微信云托管 | 免备案，`callContainer` 自动注入 OpenID |
| 数据库 | MySQL 8.0（Serverless） | 金额一律 `DECIMAL` |
| 静态资源 | 对象存储 + CDN | 公仔与实景图，避开 2MB 主包限制 |

```mermaid
flowchart LR
    MP["Taro 客户端"] --> GW["云托管网关 (注入 X-WX-OPENID)"]
    MP --> CDN["对象存储 + CDN"]
    GW --> GO["Go 服务"]
    GO --> DB["MySQL 8.0"]
```

## 二、架构约定

1. **鉴权中间件独立**：业务只从 `context` 取 OpenID；本地用 `X-Dev-OpenID` 模拟。
2. **只用 `GET` 和 `POST`**：全站 REST JSON 接口统一仅使用 `GET` 与 `POST`，不用 `PUT` / `PATCH` / `DELETE`，不绑定云托管 SDK。
3. **环境变量配置**：`PORT`、`DATA_DIR`、DSN 等均由环境变量注入。

## 三、工程结构

- **前端** `frontend/src/`：`domain/`（纯计算）、`platform/`（存储、震动、请求）、`store/`（状态）、`components/` + `views/`。
- **后端** `backend/internal/`：`handler/`（接口）、`domain/summary`（`big.Rat` 穿透汇总）、`domain/consts`（行业编码）、`store/`（当前为 `LocalJSONStore`，写入 `backend/data/`）。
- **联调**：前端直连 `127.0.0.1:8080`，后端未启动时回退本地缓存。

## 四、接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/v1/health` | 健康检查 |
| GET | `/api/v1/companies` | 严选名录 + 汇率 |
| GET | `/api/v1/bootstrap` | 用户状态（打孔容量、持仓、顺序、打孔记录） |
| GET | `/api/v1/holdings/summary` | 单公司原币穿透 + 集团 CNY 汇总（仅聚合 `shares > 0`） |
| POST | `/api/v1/punches` | 为新公司打孔（永久席位，不绑定股数，上限 20 家） |
| POST | `/api/v1/holdings/shares` | 调整已打孔公司持股数（`>= 0`；`0` 清仓保留记录，免耗孔） |
| POST | `/api/v1/holdings/order` | 保存展柜在持公司拖拽排序 |
| POST | `/api/v1/orders/punch-pack` | 扩容买断（每批 +4 孔，封顶 20 孔） |
| POST | `/api/v1/feedbacks` | 许愿与反馈（每人每日 1 条，超限 `429`） |

## 五、数据表

DDL 见 `backend/sql/`（`000`–`006` 按序执行，种子 `seeds/dev_seed.sql`）。

| 表 | 层 | 要点 |
| --- | --- | --- |
| `companies` | 公共 | 原币 TTM 缓存，金融业毛利率 / FCF 为 `NULL` |
| `fx_rates` | 公共 | 外币兑 CNY 最新汇率 |
| `users` | 用户 | `user_id` 自增，`openid` / `unionid` 唯一，`punch_capacity`（默认 4，上限 20） |
| `user_holdings` | 用户 | `(user_id, company_id)` 主键，`shares >= 0`（清仓保留 `0` 股记录） |
| `user_feedbacks` | 用户 | Append-Only，`(user_id, feedback_date)` 唯一 |
| `user_punches` | 用户 | 永久打孔席位，Append-Only，`(user_id, company_id)` 唯一 |

- **精度**：金额与汇率用 `DECIMAL`，股数用 `BIGINT UNSIGNED`，禁用浮点。
- **多币种**：公司按原币存储，集团汇总时按 `fx_rates` 折算 CNY。

## 六、定时任务（待实现）

| 任务 | 频率 | 职责 |
| --- | --- | --- |
| `sync_company_ttm` | 每日 | 刷新总股本与 TTM 财报，更新 `ttm_updated_quarter` |
| `sync_fx_rates` | 每日 | 拉取外币兑 CNY 汇率 |
| `scrape_company_events` | 每日 | 公司事件搜刮器：抓取严选公司分红、回购与经营公告，供「动态」与旅行奶牛使用 |

## 七、小程序注意事项

- 只用 `@tarojs/components`；微信专属能力收口在 `platform/`。
- Taro H5 会把标签选择器（如 `textarea`）改写成 `taro-*-core`，样式请用类名（如 `.taro-textarea`）。
- 小程序不支持内联 `<svg>`：实景图、进度环上线前换成 CDN 图片 / Canvas / CSS。
