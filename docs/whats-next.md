# OAKTREE CLUB · What's Next

> 路线图与近期优先级唯一出处。现状见 [tech-design.md](./tech-design.md)。

---

## 一、近期已完成

1. [x] **从严精选 21 家核心 A 股现金牛 & 5 年股东回报建档**：按「中证 A50 交集 15 家 + 7 家高分红龙头（剔除周期下行的海螺水泥）」收敛为 21 家核心资产（8 大行业、2026Q3 真实 TTM 数据），并完成 2021–2025 每股分红+回购建档（见 [core-21-shareholder-return.md](./core-21-shareholder-return.md)）。
2. [x] **UI 细节与交互精修**：顶栏橡树与主机下巴彩色刺绣种子透明底无框化、底栏去方块框、软盘架左右居中箭头与去底部留白、名录本地即时检索（支持 `600519` / `519`）、50 条巴芒语录补齐真实历史出处并移除「换一条」。
3. [x] **「电报」Tab 全栈落地**：`007_company_events.sql`、`GET /api/v1/events`、整屏 `MacTerminal` 集团经营电报流及 `scrape_company_events` 定时抓草稿脚本。
4. [x] **用户许愿回信**：原表回信字段、用户回信箱（`DISK 02` 未读红点）与 Go 内置 `/admin/feedbacks` 开发者回信工作台。
5. [x] **MySQL 持久化与云托管生产就绪**：`MySQLStore` 全量实现、`//go:embed` 自动 DDL 迁移（`001`–`008`）、首次启动自动建库、生产鉴权加固、国内镜像加速 `Dockerfile` 与 15s 冷启动超时适配。
6. [x] **微信小程序全量兼容改造**：清零内联 `<svg>`（`<Image>` Base64 SVG Data URI）、`:root, page` 与 `defineConstants` 适配、`dist/weapp` 轻量打包（`wcsc` 0 报错）。

---

## 二、上线冲刺（v1.0，待个体工商户执照下发后启动）

- [ ] **正式小程序注册、备案与提审发布**：待个体工商户营业执照下发后，一步完成正式主体小程序注册与备案、上传 `app-resource/oaktree-club-logo.jpg` 头像、配置《用户隐私保护指引》并提审。
- [ ] **微信云托管正式部署与联调**：拿到正式 AppID 后开通微信云托管 + Serverless MySQL，绑定 GitHub `main` 建服、配置环境变量与定时触发器，前端注入云环境 ID 打通 `callContainer` 真机联调。

---

## 三、后续迭代（v1.1+）

- [ ] **核心七席（七圣徒 / Sainted Seven）**：致敬巴菲特 1988/1989 股东信，在 20 孔卡匣体系内支持标记 ≤7 家核心重仓公司入席金槽、总部 `ALL / SAINTED 7` 切换与核心现金流/分红贡献度进度条、《我的七圣徒》电报晒单卡及第 8 席 `+1` 彩蛋。
- [ ] **商业化支付接入**：新增 `punch_orders` 支付流水表，接入微信支付 v3 统一下单与 `wx_tx_id` 幂等回调（个体工商户主体就绪后接入）。
