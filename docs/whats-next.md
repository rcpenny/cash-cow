# CASH COW · What's Next

> 路线图与近期优先级唯一出处。现状见 [tech-design.md](./tech-design.md)。

---

## 近期优先级

1. [ ] **全链路验收与打磨**：系统验证现有所有 API、前端交互流程与 UI 细节打磨（verifying all current APIs, frontend interactions and UI polish）。
2. [ ] **文档与代码清理**：基于最新状态整理所有 `.md` 文档，并清理已废弃的旧 UI 代码（organize all md files based on latest status and delete obsolete UI codes）。
3. [ ] **「动态」Tab 方案设计**：启动「动态」页设计，明确如何筛选与摘取最有价值的公司信息（财报、分红、回购、关键经营动态）。
4. [ ] **用户许愿回信**：实现用户反馈/许愿的回复机制，让用户能在 App 内看到自己提交的 feedback 的官方回信。

---

## 后续规划

- [ ] **MySQL 持久化与云托管部署**：补 `MySQLStore`，打通微信云托管 `callContainer`。
- [ ] **商业化支付接入**：新增 `punch_orders` 支付流水表，接入微信支付 v3 统一下单与 `wx_tx_id` 幂等回调。
- [ ] **小程序真机验收**：替换内联 SVG，在微信开发者工具完成真机测试。
