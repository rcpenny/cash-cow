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
- **后端** `backend/`：默认 `:8080`（`PORT` / `DATA_DIR` 可覆盖）；`Store` 接口当前由 `LocalJSONStore` 实现（`backend/data/<openid>.json`）；本地用 `X-Dev-OpenID` 模拟登录。
- **现有接口**：`GET /api/v1/health`、`GET /api/v1/bootstrap`、`PUT /api/v1/state`、`POST /api/v1/holdings/add`、`POST /api/v1/punch-card/buy-pack`、`POST /api/v1/dev/reset`。
- **联调**：前端直连 `127.0.0.1:8080`，后端未启动时回退本地缓存。

## 四、数据库原则

DDL 见 `backend/sql/`（`000`–`011` 按序执行，开发种子 `seeds/dev_seed.sql`）。
1. **精度**：股数、股本、分红、金额全部 `DECIMAL`，禁用浮点。
2. **公共层与用户层分离**：公共层是公司名录、年报参数、公共事件（锚点为股权登记日）；用户层是持仓、持仓流水、签收记录、打孔记录（`punch_history`）与买断订单（支付回调需幂等）。
3. **年度账本不可变**：每年封存为 `JSON` 快照，后续调仓不改写历史来信。

## 五、小程序注意事项

- 只用 `@tarojs/components`，避免小程序不支持的 CSS 选择器。
- 微信专属能力收口在 `src/platform/`，H5 走 Mock。
- 小程序不支持内联 `<svg>`：实景图、地图、进度环上线前需换成 CDN 图片 / Canvas / CSS。
- 冷启动约 1 秒：多阶段构建精简镜像，前端先渲染缓存骨架。

## 六、技术待办

- [ ] API 契约沉淀为 OpenAPI（打孔卡部分已在 whats-next 草拟）
- [ ] 补 `MySQLStore`，部署云托管并打通 `callContainer`
- [ ] 小程序真机兼容：替换内联 SVG 并在开发者工具验收
