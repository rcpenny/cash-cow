# CASH COW · What's Next

> 路线图与技术待办的唯一出处。现状见 [tech-design.md](./tech-design.md)。

---

## 一、上线前

- [ ] **MySQL 持久化**：补 `MySQLStore`，部署云托管并打通 `callContainer`。
- [ ] **每日 Cron Jobs**：`sync_company_ttm` + `sync_fx_rates` + `scrape_company_events`（公司事件搜刮器）。
- [ ] **小程序真机**：替换内联 SVG，在开发者工具完成真机验收。
- [ ] **接口对齐**：前端仍调用已移除的 `/api/v1/punch-card/buy-pack`，需随打孔卡回归一并处理。
- [x] 用户反馈表（#10）。

## 二、打孔卡回归服务端

规则与接口设计见 [twenty-hole-punch-card.md](./twenty-hole-punch-card.md)。

- [ ] 新增 `punch_history` 表与 `POST /api/v1/holdings/punch`。
- [ ] 卡槽买断：`POST /api/v1/orders/punch-pack` + 微信支付 v3 回调（幂等）。
- [ ] `PUT /state` 只保留展柜顺序等非关键状态。

## 三、旅行奶牛引擎

玩法见 [cash-cow-travel.md](./cash-cow-travel.md)。

```mermaid
flowchart LR
    SRC["公开公告"] --> FETCH["Go 定时拉取"]
    FETCH --> LLM["LLM 人话草稿"]
    LLM --> REVIEW["人工审核"]
    REVIEW --> INTEL[("public_intel_events")]
    OPEN["用户打开 App"] --> EVAL["懒计算结算"]
    INTEL --> EVAL
    EVAL --> CARD["出门纸条 / 带回明信片"]
```

- **懒计算**：云托管缩容到 0，不跑常驻定时器；打开 App 时按 `now - last_trip_at` 当场结算。
- **掉落优先级**：持仓公司新情报 → 跨公司 SSR 串门 → 节气与日常巡厂。
- [ ] 新增 `public_intel_events` / `user_trips` / `user_postcards` 三张表。
- [ ] 写 `cmd/intel-ingest`，先抓 1–2 家公司公告生成明信片草稿。

## 四、视觉

- [ ] 补神华 3D 公仔，试做招财猫耳 × 现金奶牛。
