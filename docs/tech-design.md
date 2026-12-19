# CASH COW · 技术方案

> 记录技术选型与现有工程形态。目标接口与排期见 [whats-next.md](./whats-next.md)。

---

## 一、技术栈

原则：轻交互重质感、低运维、快速上线、可平滑迁移。

| 层级 | 选型 | 说明 |
| --- | --- | --- |
| 前端 | Taro 4 + React 18 + TypeScript | 一份代码输出 H5（浏览器自检）与微信小程序 |
| 后端 | Go 标准库 `net/http` + Docker | 零外部依赖、冷启动快；支付 SDK 等按需引入 |
| 部署 | 微信云托管 | 免域名备案，`wx.cloud.callContainer` 自动注入 OpenID |
| 数据库 | 云托管 MySQL 8.0（Serverless） | 金额与股数一律 `DECIMAL` |
| 静态资源 | 云托管对象存储 + CDN | 公仔、实景图，避开 2MB 主包限制 |

```mermaid
flowchart LR
    MP["Taro 客户端 (小程序 / H5)"] --> GW["云托管网关 (注入 X-WX-OPENID)"]
    MP --> CDN["对象存储 + CDN"]
    GW --> GO["Go 服务"]
    GO --> DB["MySQL 8.0"]
    GO --> WX["微信支付 v3"]
```

---

## 二、架构约定

1. **鉴权中间件独立**：业务代码只从 `context` 取 OpenID；迁出云托管时只换中间件（`wx.login` + JWT）。
2. **标准 REST JSON**：不绑定云托管 SDK，本地用测试 Header 模拟登录。
3. **环境变量配置**：DSN、存储前缀、支付参数均由环境变量注入。

## 三、现有工程

- **前端** `frontend/src/`：`domain/`（纯计算，零平台依赖）、`platform/`（存储、震动、请求适配）、`store/GroupContext.tsx`（状态与持久化）、`components/` + `views/`。
- **后端** `backend/`：默认 `:8080`（`PORT` / `DATA_DIR` 可覆盖）；`internal/domain/consts` 维护行业整数编码，`internal/domain/summary` 使用标准库 `math/big.Rat` 计算原币穿透与集团 CNY 汇总；`Store` 接口当前由 `LocalJSONStore` 实现（`backend/data/<openid>.json`）；本地用 `X-Dev-OpenID` 模拟登录。
- **现有接口**：`GET /api/v1/health`、`GET /api/v1/companies`、`GET /api/v1/bootstrap`、`GET /api/v1/holdings/summary`、`PUT /api/v1/state`、`POST /api/v1/holdings`、`PATCH /api/v1/holdings/{companyId}/shares`、`DELETE /api/v1/holdings/{companyId}`、`POST /api/v1/dev/reset`、`POST /api/v1/dev/onboarding-empty`。
- **联调**：前端直连 `127.0.0.1:8080`，后端未启动时回退本地缓存。

## 四、数据库原则

DDL 见 `backend/sql/`（`000`–`004` 按序执行，开发种子 `seeds/dev_seed.sql`）。
1. **精度**：金额与汇率一律 `DECIMAL`，股数与总股本使用 `BIGINT UNSIGNED`，禁用浮点。
2. **公共层与用户层分离**：公共层为 `companies`（原币 TTM 缓存 + 生成列 `ttm_owner_earnings`）与 `fx_rates`（最新外币汇率）；用户层为 `users`（`user_id` 自增主键 + `openid`/`unionid` 唯一索引）与 `user_holdings`（`user_id` + `company_id` + `shares > 0`）。
3. **多币种折算**：公司维度按原币存储（如腾讯财报 CNY、分红 HKD），集团汇总时由后端按 `fx_rates` 折算为 CNY。

## 五、定时任务（Cron Jobs）

| 任务 | 频率 | 目标表 | 职责 |
| --- | --- | --- | --- |
| `sync_company_ttm` | 每日定时 | `companies` | 同步严选公司最新总股本、TTM（最近 4 季度）营收/毛利率/归母净利/自由现金流/现金分红，更新 `ttm_updated_quarter`（金融行业毛利率与 FCF 置 `NULL`，生成列自动取净利润） |
| `sync_fx_rates` | 每日定时 | `fx_rates` | 拉取最新外币兑 CNY 汇率（HKD / USD 等），覆盖更新 `rate_to_cny` 与 `updated_at`，供集团汇总折算使用 |

## 六、小程序注意事项

- 只用 `@tarojs/components`，避免小程序不支持的 CSS 选择器。
- 微信专属能力收口在 `src/platform/`，H5 走 Mock。
- 小程序不支持内联 `<svg>`：实景图、地图、进度环上线前需换成 CDN 图片 / Canvas / CSS。
- 冷启动约 1 秒：多阶段构建精简镜像，前端先渲染缓存骨架。

## 七、技术待办

- [ ] 补 `MySQLStore`，部署云托管并打通 `callContainer`
- [ ] 实现每日 Cron Jobs：`sync_company_ttm`（刷新公司 TTM）与 `sync_fx_rates`（拉取最新汇率）
- [x] 设计并落地用户反馈记录表（承接「许愿与反馈」入口）
- [ ] 小程序真机兼容：替换内联 SVG 并在开发者工具验收
