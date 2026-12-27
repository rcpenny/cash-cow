# OAKTREE CLUB · What's Next

> 路线图与近期优先级唯一出处。现状见 [tech-design.md](./tech-design.md)。

---

## 一、近期已完成

1. [x] **全链路验收、文档与代码清理**：清理废弃旧 UI 代码与冗余资源，全栈文档对齐最新状态。
2. [x] **「电报」Tab 全栈落地**：`007_company_events.sql`、`GET /api/v1/events`、整屏 `MacTerminal` 集团经营电报流及 `scrape_company_events` 定时抓草稿脚本。
3. [x] **用户许愿回信**：原表回信字段、用户回信箱（`DISK 02` 未读红点）与 Go 内置 `/admin/feedbacks` 开发者回信工作台。
4. [x] **OAKTREE CLUB 品牌与 Route A 工作站升级**：30 家 A 股现金牛扩容、品牌色圆角珐琅徽标、1984 黑白木刻橡树微标、橡果→橡叶→橡树底栏、总部在持明细清单、脱敏电报晒单卡及 50 条巴菲特/芒格随机语录。
5. [x] **MySQL 持久化与云托管生产就绪**：`MySQLStore` 全量实现、`//go:embed` 自动 DDL 迁移（`001`–`008`）、云托管环境变量与 HTTP 定时触发器、`Dockerfile`（7.1 MB 静态镜像）。
6. [x] **微信小程序全量兼容改造**：清零内联 `<svg>`（`<Image>` Base64 SVG Data URI）、`:root, page` 与 `defineConstants` 适配、`dist/weapp` 瘦身至 608 KB（`wcsc` 0 报错）。

---

## 二、上线冲刺（v1.0）

- [ ] **微信云托管正式部署与联调**：绑定 GitHub `main` 建服、开通 Serverless MySQL、配置环境变量与定时触发器，前端注入云环境 ID 打通 `callContainer` 真机联调。
- [ ] **小程序注册、备案与提审发布**：以「橡树俱乐部」主体完成注册与小程序备案、上传 `app-resource/oaktree-club-logo.jpg` 头像、配置《用户隐私保护指引》并提交微信审核。

---

## 三、后续迭代（v1.1+）

- [ ] **核心七席（七圣徒 / Sainted Seven）**：致敬巴菲特 1988/1989 股东信，在 20 孔卡匣体系内支持标记 ≤7 家核心重仓公司入席金槽、总部 `ALL / SAINTED 7` 切换与核心现金流/分红贡献度进度条、《我的七圣徒》电报晒单卡及第 8 席 `+1` 彩蛋。
- [ ] **展示/语录字体升级（得意黑 `Smiley Sans`）**：SIL OFL 1.1 免费可商用，用于总部巴菲特/芒格语录条、晒单长图主标题与年度股东信海报；小程序端通过 `Taro.loadFontFace` 走 CDN 异步加载（不占 2MB 主包）。
- [ ] **商业化支付接入**：新增 `punch_orders` 支付流水表，接入微信支付 v3 统一下单与 `wx_tx_id` 幂等回调（需企业/个体工商户主体）。
