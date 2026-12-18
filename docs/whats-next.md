# CASH COW · What's Next

> 当前初版已收口为 4 张核心表（`companies` / `fx_rates` / `users` / `user_holdings`）与 `GET /api/v1/holdings/summary` 联调闭环。以下优先事项完成后，再按需引入打孔卡与旅行奶牛专题能力。现状见 [tech-design.md](./tech-design.md)。

---

## 零、近期优先事项（初版上线前）

- [ ] **MySQL 持久化**：补 `MySQLStore` 对接 `backend/sql/000`–`004`，部署微信云托管并打通 `callContainer`
- [ ] **每日 Cron Jobs**：实现 `sync_company_ttm`（刷新公司 TTM 财报与股本）与 `sync_fx_rates`（每日拉取最新外币汇率）
- [ ] **用户反馈记录表**：新增 DDL 与提交接口，承接总部「许愿与反馈」入口
- [ ] **小程序真机适配**：替换内联 SVG，在微信开发者工具完成真机验收

---

## 一、后续专题：20 孔打孔卡（暂缓，按需引入）

### 体验要点
1. **冷启动**：0 持仓时递一张空白打孔卡——「如果一生只有 20 次投资机会，第 1 个孔写哪家？」选公司 → 打孔动画 → 拆盲盒入柜。
2. **扩容**：免费 4 孔用完后弹出 ¥20 / 4 槽买断，并说明收入去向运营基金。
3. **删旧**：二次确认，展示当初的买入理由，提示孔不返还。
4. **满 20 槽换股**：先移除旧公司，再买卡槽。
5. **误触宽限**：10 分钟内可撤销一次。

### 目标接口（服务端为唯一真相源）

| 接口 | 逻辑 |
| --- | --- |
| `POST /api/v1/holdings/punch` | 事务锁用户 → 校验槽位与余孔 → 写持仓、流水、`punch_history` |
| `DELETE /api/v1/holdings/{companyId}` | 移出持仓、记流水、孔置为已移出（不返还）；`?undo=true` 走 10 分钟撤销 |
| `PATCH /api/v1/holdings/{companyId}/shares` | 只改股数，不碰打孔记录 |
| `POST /api/v1/orders/punch-pack` | 微信支付 v3 下单；本地模拟返回 `mock_paid` |
| `POST /api/v1/webhooks/wxpay` | 验签 → `wx_tx_id` 幂等 → 订单置已付、`purchased_batches + 1` |

现有 `holdings/add` 将被 `holdings/punch` 取代，`punch-card/buy-pack` 将被 `orders/punch-pack` + 回调取代，`PUT /state` 只保留展柜顺序等非关键状态。

---

## 二、旅行奶牛：情报管道 + 懒计算引擎

```mermaid
flowchart TB
    SRC["公开公告 / 财报"] --> FETCH["Go 定时拉取 (每日 1-2 次)"]
    FETCH --> LLM["LLM 人话草稿"]
    LLM --> REVIEW["1 分钟人工审核"]
    REVIEW --> INTEL[("public_intel_events")]
    OPEN["用户打开 App (bootstrap)"] --> EVAL["懒计算结算"]
    INTEL --> EVAL
    EVAL --> TRIP["出门留纸条 (user_trips)"]
    EVAL --> DROP["带回明信片 (user_postcards)"]
```

- **为什么懒计算**：云托管缩容到 0，不跑常驻定时器；用户打开 App 时按 `now - last_trip_at` 当场结算。
- **掉落优先级**：① 持仓公司的新真实情报 → ② 跨公司 SSR 串门（持有时长 + 行囊）→ ③ 节气 / 日常巡厂。
- **表**（`user_trips` / `user_postcards` 已在 `backend/sql/011_travel_cow.sql`；`public_intel_events` 待新增）：
  - `public_intel_events`：`company_id, intel_type, publish_date, event_date, pre_trip_days, source_name, source_url, cow_postcard_title, cow_postcard_msg, rarity, status`
  - `user_trips`：`openid, company_id, charm_id, departed_at, expected_return_at, target_intel_id`
  - `user_postcards`：`openid, template_or_intel_id, rarity, companies_json, is_read, received_at`

---

## 三、行动清单

- [x] **Step 1 · 打孔卡切到服务端**：前端 `addCompany` / `removeCompany` / `buyPunchPack` 改调上表接口；加 10 分钟撤销、删旧二次确认、0 持仓冷启动引导。
- [ ] **Step 2 · 旅行奶牛引擎原型**：在 `backend/sql/` 补 `public_intel_events`（扩展 `011_travel_cow.sql`）与 `internal/frog/scheduler.go`，内置一批真实情报种子，在 `bootstrap` 时结算；写 `backend/cmd/intel-ingest` 抓 1–2 家公司公告生成明信片草稿。
- [ ] **Step 3 · 视觉与真机**：补中国神华 3D 公仔，试做招财猫耳 × 现金奶牛；替换内联 SVG，跑通小程序真机预览。
- [ ] **Step 4 · 云端上线**：补 `MySQLStore`，部署云托管，打通 `callContainer` 与微信支付 v3。
