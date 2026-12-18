# CASH COW 开发与优化日志（Dev Log）

> 约定：按时间倒序记录，每次 `gcam` 提交后将本轮所有开发与优化记录补充到此文档。

---

## 2026-12-18（午后）

**Commit**：`style: borderless breathable UI polish, HQ TTM dotted tooltips, macro sectors & UX design tokens`

- **「总部 → 控股集团概览」排版重构与 TTM 口径升级（`HqView.tsx`、`FactorySheet.tsx`、`app.css`）**：
  - 标题对齐 `HOLDING GROUP SUMMARY` → **`控股集团概览`**，`已屏蔽市场先生` 与英文 kicker 严格同行居中对齐，拉开主标题与主指标带间距；
  - 将「今年落袋」与「🌳 第 X 天 · 时间站在你这边」组合为对称双栏柔暖米色主带；
  - 6 项核心财务指标（`营业收入`、`净利润`、`自由现金流`、`毛利率`、`净利率`、`分红率`）彻底去除外框、底色与表格网格线，改为无框留白排版 + 极淡点状虚线暗示，悬停/轻点即展示 **TTM（最近 4 个季度）** 穿透计算方式；
  - 「旗下实业构成」按大类行业聚合（`消费 / 金融 / 能源 / 工业 / 科技`）并去除椭圆外框；
  - 「市场先生」提示条移至「今年落袋」正上方，去掉虚构的 `-0.42%` 涨跌幅，改为零行情依赖的简短格雷厄姆式轮换文案（末尾不加句号）。
- **全站三 Tab 统一「无框留白呼吸」视觉语言（`app.css`）**：
  - 「总部」`ABOUT CASH COW` 去外框直接落在纸白画布上；「动态」奥马哈金库条/筛选标签/大事件卡去硬框；「实业」顶部打孔卡条去嵌套胶囊框。
- **沉淀视觉规范（`ux-design.md`）**：锁定 CASH COW Logo 红蓝双主色（`#DC2E24` + `#1B4B84`），新增「五、数据卡片与指标排版规范（去表格感 · 留白呼吸原则 · 去重复 `?` 噪音 · Toast/Tooltip 末尾不加句号）」。

---

## 2026-12-18（续）

**Commit**：`refactor: remove Annual Shareholder Letters code for Q1 MVP & move back to product-design.md backlog`

- **精简「总部」首期范围（移除「历年实业来信」）**：
  - 鉴于预计明年 Q1 首发上线，暂不需要「历年实业来信」书架功能，已将相关 UI、弹窗分支、2025 快照计算及 ~158 行样式完整清理（`HqView.tsx`、`FactorySheet.tsx`、`calculator.ts`、`types.ts`、`app.css`），小程序包同步减重 ~350 kB；
  - 将「历年实业来信（预计上线满一年后启用）」移回 `product-design.md` 的 Pending List。

---

## 2026-12-18

**Commit**：`refactor: polish HQ Group Summary (compact 万/亿, dynamic sectors, holding days) & BRK-style About footer sheets`

- **「总部 → 集团总账」精细化打磨（`HqView.tsx`、`calculator.ts`、`app.css`）**：
  - 新增 `fmtCompact` 紧凑金额格式化：`营业收入`、`净利润`、`自由现金流` 超过 10 万自动换算为「万 / 亿」（如 `¥59.5万`），防止大额组合在三列网格溢出；
  - 去掉「集团总账」顶部冗余的现金奶牛 icon，新增 `🌳 控股经营第 X 天 · 时间站在你这边` 长期主义陪伴锚点；
  - 移除写死的「旗下酒厂 / 旗下银行 / 其他实业」，改为按每家公司真实所属行业动态聚合的「旗下实业构成」标签（精准适配任意持仓数量与行业）。
- **「总部」元信息解耦 + BRK 官网风极简页脚（`HqView.tsx`、`FactorySheet.tsx`、`PunchCardBanner.tsx`）**：
  - 将「CASH COW 运营基金」「数据口径与合规声明」「开发者说 · 许愿公司与重置」从总部厚重大卡抽离为底部极简 3 行 `ABOUT CASH COW` 入口，点击分别弹出对应半屏 Sheet，让「总部」100% 聚焦用户个人控股集团（`集团总账` + `历年实业来信`）；
  - 在「20 孔投资打孔卡」买卡槽按钮下方联动挂载 `支持资金将透明汇入 CASH COW 运营基金 ›` 轻量入口。
- **文档更新（`product-design.md`）**：补充「动态页『时间线 / 分红日历』切换 + 待到账预告条」至 Pending List，并移除过时的「附录：种子持仓」表格。

---

## 2026-12-15（续）

**Commit**：`feat: add custom pop-art company icons on 20-slot Punch Card & unify X/20 punch count`

- **20 孔打孔卡公司专属复古波普图标（`frontend/src/components/PunchCompanyIcon.tsx`）**：
  - 参照打孔机粗墨黑描边 + 透明无外框风格，为 4 家核心公司绘制专属打孔图标（飞天茅台瓷瓶、五粮液普五多棱水晶瓶、招行风格古典银行金库、美的空调外机），并顺手补齐名录其余 4 家公司同风格图标（水电大坝、运煤专列、数字云、草原鲜奶瓶）；已移出孔位自动置灰半透明保留印记。
- **全站统一 `已打 X / 20 孔` 口径（`PunchCardBanner.tsx`、`CabinetGrid.tsx`、`FactorySheet.tsx`）**：
  - 将 `已打 4 / 4 孔` 统一修正为 `已打 4 / 20 孔`（并单独标注 `已解锁 4/20 · 可打 0 孔`），贴合巴菲特 20 孔打孔卡心智。

---

## 2026-12-15

**Commit**：`feat: server-side 20-slot Punch Card lifecycle, collapsible Puncher banner, HQ Group Summary & 3-tab streamline`

- **「巴菲特 20 孔打孔卡」真服务端校验 + 全生命周期闭环（Step 1 完成）**：
  - **Go 后端事务接口（`backend/`）**：新增/升级 `POST /api/v1/holdings/punch`（校验 20 槽上限与剩余孔数，记录 `punchedAt` 时间戳与 `reason` 买入理由时间胶囊）、`DELETE /api/v1/holdings/{companyId}`（支持 10 分钟内 `?undo=true` 手滑撤销并退还该孔，超时返回 `409`，常规移出永久留孔不返还）、`PATCH /api/v1/holdings/{companyId}/shares`（仅改股数不耗孔）、`POST /api/v1/dev/onboarding-empty`（0 持仓冷启动体验），并补充 `api_test.go` 全生命周期单测；
  - **前端接入与 UX 闭环（`frontend/`）**：`addCompany` / `removeCompany` / `buyPunchPack` / `stepShares` 直连 Go 后端事务接口（离线优雅回退）；公司名录新增「买入理由时间胶囊」录入、「删旧二次确认面板（回顾时间胶囊 + 10 分钟内误触撤销按钮）」；新增 `OnboardingModal.tsx`「0 持仓首次打下第 1 孔」复古牛皮纸引导弹窗。
- **「实业」页置顶可折叠 20 孔打孔卡 + 透明打孔机动效 Icon**：
  - 新增 `PunchCardBanner.tsx`，将 20 孔打孔卡移至「实业」最顶部并默认收起（展示 20 颗迷你打孔点与 `展开 ▾`），展开后以 **每行 4 个 × 共 5 行** 呈现（每行对应 1 批 4 卡槽），打孔位居中显示完整公司名（如 `贵州茅台`、`招商银行`）；
  - 新增 `PuncherIcon.tsx` 透明无外框的复古波普风「打孔机动效 Icon」（波普红压柄 + 钴蓝底座 + 咔哒压合与纸屑掉落动效，含小程序端轻量 CSS 等价实现）。
- **「总部」升级为「集团总账」+ 精简 3-Tab 结构**：
  - 将原首页「今年落袋」移至「总部」置顶并升级为 **`HOLDING GROUP SUMMARY · 集团总账`**，为 8 家严选公司补齐毛利率（`grossMargin`）与自由现金流（`freeCashFlow`），按持股比例实时穿透汇总 `营业收入`、`净利润`、`自由现金流`、`毛利率`、`净利率`、`分红率`；
  - 移除「总部」冗余的「公司名录与持股记录」卡片，并彻底移除底栏「版图」Tab 及相关死代码（`AtlasView.tsx`、`ChinaAtlasMap.tsx`、`atlas` 字段与 ~305 行 `.atlas-*` 样式），底栏回归 `实业 · 动态 · 总部` 三栏均分；
  - 同步将 Step 2（懒计算旅行奶牛引擎 + 公开情报库）记入 `product-design.md` 待开发清单；完成 `go test`、`tsc --noEmit`、`build:h5`、`build:weapp` 与浏览器端到端验证。

---

## 2026-12-12（续）

**Commit**：`docs: add whats-next.md full-stack blueprint for 20-slot Punch Card & Buffett-perspective Travel-Cow Intel system`

- **新增下一阶段架构蓝图与作业清单（`whats-next.md`）**：
  - 沉淀「**巴菲特 20 孔打孔卡**」全生命周期 UX（0 持仓冷启动、10 分钟误触撤销宽限期、删旧二次确认）与 Go 事务 / 微信支付 v3 幂等接口契约；
  - 沉淀「**旅行奶牛**」惊喜系统 × 巴菲特董事长 6 大实业关注维度，设计「公开公告采集 + 离线 LLM 人话草稿 + 1 分钟人工审核」情报管道与 Serverless 友好的「懒计算（Lazy Evaluation）调度引擎」；
  - 梳理 4 步可执行的 Homework Checklist 并同步链接至 `README.md` 文档索引。

---

## 2026-12-12

**Commit**：`feat: add local Go backend simulator (Auth middleware, JSON store, MySQL 8.0 DDL, Dockerfile) & wire Taro frontend`

- **搭建本地 Go 后端模拟服务（`backend/`）**：
  - 安装 Go `1.27.5`，采用零外部依赖的标准库 `net/http` 服务（`cmd/server/main.go`），编译极快、冷启动友好；
  - `internal/middleware/auth.go`：严格按 `tech-design.md` 实现独立鉴权中间件，读取 `X-WX-OPENID` / `X-Dev-OpenID` 注入 `context`；
  - `internal/store/`：抽象 `Store` 接口，本地提供线程安全、原子落盘的 `LocalJSONStore`（按 OpenID 存入 `backend/data/<openid>.json`），方便后续无缝切换 MySQL 8.0；
  - `internal/handler/api.go`：提供 `/api/v1/health`、`/api/v1/bootstrap`、`PUT /api/v1/state`、`POST /api/v1/holdings/add`（服务端强校验 20 槽上限与不可逆打孔卡）、`POST /api/v1/punch-card/buy-pack`、`POST /api/v1/dev/reset`；
  - 同步交付生产级 MySQL 8.0 建表 DDL（`backend/migrations/001_init.sql`，全 `DECIMAL` 精度）与微信云托管多阶段 `backend/Dockerfile`。
- **前后端真实联调（`frontend/`）**：
  - 激活 `frontend/src/platform/request.ts` 直连本地 Go 后端（`http://127.0.0.1:8080`），后端未启动时自动静默回退本地缓存；
  - 在 `GroupContext.tsx` 接入启动拉取（`GET /api/v1/bootstrap`）与变更防抖落盘（`PUT /api/v1/state`），在「总部」底部实时展示 `● GO 本地后端已连接 (127.0.0.1:8080) · 数据实时落盘`；
  - 完成 `go build`、`tsc --noEmit`、`build:h5`、`build:weapp` 与浏览器端到端联调验收。

---

## 2026-12-11（旅行青蛙式自主公仔世界 + 奥马哈金库 MVP）

**Commit**：`feat: add Travel-Frog away notes, Postcard Mailbox (with SSR crossovers) & Omaha Vault sandbox`

- **旅行青蛙式「自主公仔世界」MVP（`frontend/src/domain/frogWorld.ts`、`CabinetGrid.tsx`、`FactorySheet.tsx`）**：
  - **展柜出差小纸条**：公仔可自主出门打工，空位展示微倾复古便利贴纸条，点击迎回公仔并立即拆收新明信片；
  - **实业明信片信箱 & 行囊干粮**：首页展柜顶部新增 `📮 信箱` 未读角标入口，内置 12 款复古明信片（含 4 款双公仔跨公司串门 SSR 合照：茅台×招行、美的×茅台、伊利×腾讯、长电×神华），支持塞入「草根调研本 / 跨城串门机票 / 十年耐心护身符」主动派公仔出门；
- **「奥马哈金库」分红资本配置沙盘（`TimelineView.tsx`、`FactorySheet.tsx`、`GroupContext.tsx`）**：
  - **复投养新牛**：把已签收分红划拨增持名下公司（不消耗 20 孔打孔卡），实时换算新增股数、来年多拿分红与实物产出；
  - **实业替我买单**：内置 4 项年度生活账单并支持自定义添加，用分红一键买单并盖上复古红章「已买单 / 实业覆盖」；
  - 完成 `tsc --noEmit`、`build:h5`、`build:weapp` 与浏览器端到端全流程验收（0 console 错误）。

---

## 2026-12-11（全量文档校对与小程序比对修复）

**Commit**：`chore: align all markdown docs with latest commits and fix Taro touch-drag, compliance & weapp parity`

- **全量文档交叉校验与对齐**：
  - `README.md`：消除展格铭牌规范内部矛盾（统一为极简股票代码），同步 4-Tab 结构、20 孔打孔卡心智与当前演进阶段（阶段三：Taro 双端小程序落地）；
  - `product-design.md`：将已落地的 7 只 3D 公仔、8 家实景 SVG、4-Tab「版图」地图、红章盖印、戳一戳、拆盲盒、20 孔打孔卡、招行卷轴合规微调全部同步至「已完成」并勾选 Pending 项；
  - `tech-design.md`：同步 20 孔打孔卡不可逆记录到数据库用户层，勾选 Taro 工程初始化待办，明确小程序端内联 SVG 替换计划；
  - `legal.md` & `ux-design.md`：统一对齐「现金奶牛」母体 IP 命名，并将五粮液公仔昵称去商标化为「浓香小牛」。
- **小程序代码比对修复（`frontend/`）**：
  - `CabinetGrid.tsx`：补齐重写时遗漏的 **移动端 220ms 长按触屏拖拽排序**；
  - `FactorySheet.tsx`：补齐公司巡视详情页底部的合规免责声明，并增加 `weapp` 端实景舞台优雅降级（同时使 `weapp` 主包体积减少 21.5 kB）；
  - `catalog.ts`：公仔昵称 `五粮小牛` → `浓香小牛`，`tsc --noEmit`、`build:h5`、`build:weapp` 全部零报错通过。

---

## 2026-12-11（晚）

**Commit**：`docs: add ux-design.md with Cash Cow unified cow-IP guidelines & CMB cat-cow fusion concept`

- **新增视觉与交互规范文档（`ux-design.md`）**：沉淀 CASH COW 五色体系、字体规范、**「现金奶牛」唯一母体 IP 换装公式**、8 家严选名录奶牛换装规划表、公仔生产抠图 SOP 与核心交互仪式感标准。
- **沉淀招商银行公仔融合构想**：记录将「招小喵 / 招财猫」意象与「现金奶牛」本体融合的二创设计方向，并明确去商标化的合规边界。
- **更新 `README.md` 文档索引**：补齐 `ux-design.md` 与 `frontend/` 工程入口链接。

---

## 2026-12-11（续）

**Commit**：`feat: add Buffett 20-slot irreversible Punch Card monetization & HQ UI`

- **商业化文档定稿（`product-design.md`）**：沉淀「**巴菲特 20 孔投资打孔卡**」模式——展柜最多 20 槽、基础免费 4 槽、每 ¥20 一次性买 4 个卡槽；已有公司加仓/复投不耗孔，新增公司打掉 1 个不可逆的孔，删旧换新需消耗新打孔机会。
- **总部「20 孔投资打孔卡」组件落地（`frontend/`）**：
  - 在 `GroupContext.tsx` 完整实现打孔历史（`punchHistory`）、按批买断（`purchasedBatches`）、删旧留孔不可逆与本地持久化；
  - 在 `HqView.tsx` 与 `app.css` 打造复古牛皮纸 4×5 真实打孔卡 UI（区分「在柜已打孔 / 已移出留孔 / 可打孔 / 待解锁」四种状态），并与首页展柜铭牌、公司名录弹窗联动；
  - 完成 `tsc --noEmit`、`build:h5`、`build:weapp` 与浏览器端到端验收（重置 → ¥20 买 4 槽 → 加伊利 → 删美的验证不返孔）。

---

## 2026-12-11

**Commit**：`feat: rewrite app in Taro 4 + React + TypeScript, add Yili 3D toy, compliant CMB scroll, Asset Map & interactive rituals`

### Taro 4 + React + TypeScript 双端工程重写（`frontend/`）
- **落地 `tech-design.md` 前端选型**：在 `frontend/` 初始化 **Taro 4.3.3 + Vite + React 18 + TypeScript** 工程，同一套代码同时支持 `build:h5`（浏览器预览自检）与 `build:weapp`（微信小程序构建），`tsc --noEmit`、`build:h5` 与 `build:weapp` 全部零报错通过。
- **清晰分层架构**：
  - `src/domain/`（`types.ts`、`catalog.ts`、`calculator.ts`）：纯 TypeScript 穿透计算引擎，零平台依赖；
  - `src/platform/`（`storage.ts`、`haptic.ts`、`request.ts`）：10% 平台薄适配层（支持 `localStorage` / 小程序 Storage 自动持久化与轻震动反馈）；
  - `src/store/GroupContext.tsx`：全局状态管理与本地持久化（含总部一键「重置本地演示数据」）；
  - `src/components/` & `src/views/`：统一采用 `@tarojs/components`（`View`、`Text`、`Image`、`Slider`）重构首页展柜、动态时间线、中国实业版图、总部、实景巡视 Sheet 与拆盲盒弹层。

### 视觉收口：3D 公仔与合规微调
- **伊利股份 3D 潮玩公仔上线**：生成草原奶牛盲盒公仔，经 macOS Vision 透明底抠图归档至 `inc-resource/yili/`，接入 `frontend/src/assets/toys/yili-toy.png` 与 `demo/assets/toys/yili-toy.png`。
- **招行公仔卷轴合规微调**：将招行公仔卷轴上的「因您而变」无缝替换为金色书法「日进斗金」，同步更新 `inc-resource/cmb/`、`demo/` 与 `frontend/`。
- **中国神华 3D 公仔待补**：本次生图服务遇 `HTTP 503` 算力暂时不足，暂保留 3D 渐变质感 SVG 公仔兜底。

### 趣味交互与「版图」资产地图
- **底栏扩为 4 Tab（`实业 · 动态 · 版图 · 总部`）**：新增手绘插画风 **中国实业资产地图**（`ChinaAtlasMap`），按持仓点亮各城市迷你 3D 公仔坐标钉与实业航线，点击已点亮据点直达实景巡视，点击未点亮据点打开名录一键点亮。
- **分红 / 回购盖章仪式感**：点击「签收」或「收下增厚」触发复古红章（`已落袋 CASH COW`）/ 钴蓝章（`已增厚 +X%`）落印动效与微震动反馈。
- **展柜公仔「戳一戳」冒泡台词**：轻戳公仔触发 Q 弹反馈与专属动态实业台词气泡，再点或点底部代码铭牌进入巡视弹窗。
- **新公司「入柜拆盲盒」开箱动画**：添加新公司时自动切回展柜并播放波普盲盒摇晃 + 彩纸开箱揭晓动画。
- **移动端触屏长按拖拽排序**：补齐触屏长按换位交互；同步修复 Taro H5 `<Image>` 显式宽高渲染问题并完成全流程浏览器验收。

---

## 2026-12-10

**Commit**：`feat: BRK-inspired HQ tab, 2026/2025 shareholder letters, 8-company catalog & chronological business timeline`

### 信息架构与 BRK 设计理念
- **沉淀伯克希尔（BRK）控股心智**：写入 `README.md` 核心设计理念第一条——以「控股总部 + 旗下独立实业」组织功能，将低频高仪式感的年度致股东信收口在「总部」。
- **底栏重构为 `实业 · 动态 · 总部`**：
  - 首页视图切换按钮优化为更直白的 **`展柜 / 列表`**（替换原 `盲盒架 / 清单`）。
  - 新增 **`总部`** Tab，聚焦：历年实业来信、公司名录与持股记录、展格扩容计划、CASH COW 运营基金、关于与合规声明。
  - 原「收钱」Tab 升级为 **`动态`** 集团经营时间线。

### 总部：历年致股东信 & 8 家严选名录闭环
- **历年实业来信书架（2026 进行中 + 2025 已封存）**：以 2025.01.01 建仓首批 4 家公司为示范，区分「2026 实时进行中」与「2025 历史封存快照（不受 2026 调仓影响）」，支持点击拆开阅读。
- **公司名录与持股记录**：移除福耀玻璃，扩充 **长江电力（`600900.SH`）、中国神华（`601088.SH`）、腾讯控股（`00700.HK`）、伊利股份（`600887.SH`）** 共 8 家现金牛名录；支持新增、局部增减股数、移除，并与 4/10 展格扩容演示闭环打通。
- **4 只新公仔与实景接入**：完成 **长江电力** 与 **腾讯控股** 的 3D 潮玩公仔生成、macOS Vision 透明底抠图与归档（`inc-resource/{cypc,tencent}/`、`demo/assets/toys/`）；为中国神华与伊利股份制作 3D 渐变质感临时原创 SVG 公仔，并为 4 家新公司补齐动态 SVG 实景图。

### 动态：集团经营时间线 & 回购注销仪式感
- **三合一时间线**：按日期倒序整合 **分红派息（签收）**、**回购注销（份额长大通知单 · 收下增厚）** 与 **业务经营大事件（已阅）**，支持按 `全部 / 分红 / 回购 / 大事件` 筛选，随用户持仓实时重算。
- **回购注销「无痛增厚卡」**：将腾讯（`+3.1%`）、美的（`+0.9%`）、茅台（`+0.35%`）等回购注销换算为「份额自动长大 +X% · 相当于免费多拿 Y 股 · 每赚 1 亿归你 ¥A → ¥B」，与现金分红分栏展示。

### 文档整理与防缓存
- 重构 `产品脑暴.md` 为 **已完成（Demo 已上线）** 与 **Pending List（待做清单）** 两大部分，补充历年账本数据库、个性化事件消息系统与公司接入素材流程规划。
- 新建 `dev-log.md` 并建立每次 `gcam` 后更新日志的约定；为 `data.js`、`art.js`、`app.js`、`styles.css` 补全版本防缓存参数。

---

## 2026-12-09 · `48cce43`

**Commit**：`feat: add pop-art display cabinet, transparent toy figures, Cash Cow palette & owner-voice copy`

### 品牌视觉与配色系统
- **对齐 CASH COW Logo 五色体系**：从徽章 Logo 提取并锁定全站主题色——复古米白画布 `#F6F3EC`、波普正红 `#DC2E24`、钴蓝 `#1B4B84`、钞票绿 `#43A047`、手绘墨黑 `#18181B`。
- **字体定稿（潮玩圆润）**：确定 `Fredoka`（金额/标题/铭牌）+ `Space Mono`（辅助编号）+ 圆润中文（`Yuanti SC` / `PingFang SC`）；移除临时字体切换调试栏，Hero 主金额字号优化为 `32px`。
- **透明底徽章 Logo**：将 `cash-cow-emblem.jpg` 抠图生成 `512×512` 透明底 PNG，保存至 `app-resource/cash-cow-emblem-transparent.png` 与 `demo/assets/cash-cow-emblem.png`，接入 Hero 卡片与年度述职页。

### 我的公司展柜与 3D 潮玩公仔
- **4 家公司 3D 公仔抠图上线**：使用 macOS Vision 前景分割对茅台、五粮液、招行、美的 4 款 3D 公仔完成透明底抠图与紧致裁切（约 `512px`），原图与透明图归档至 `inc-resource/`，演示资源接入 `demo/assets/toys/`。
- **公仔微动效与材质细节**：在 `demo/art.js` 与 `demo/styles.css` 中为每只公仔增加专属待机物理动效（醉意轻晃+酒香热气、晶莹呼吸+星光、开心跃动+金光、轻快律动+凉风线条）、悬停 Q 弹反馈与磨砂亚克力展台。
- **波普钴蓝展柜升级**：摒弃初版简陋货架与偏离品牌调性的实木柜，重构为与 CASH COW 视觉一致的钴蓝厚框波普展柜（暖米网点背板 + 白色亚克力层板 + 钴蓝前缘 + 红色铆钉铭牌）。
- **铭牌极简化**：展柜标题定为「我的公司展柜」，铭牌仅保留 CASH COW 波普红股票代码（`600519.SH`、`000858.SZ`、`600036.SH`、`000333.SZ`、`EMPTY`、`LOCKED`），去除中文公司名与 `NO.01` 编号。

### 双美术体系与「股东人话」文案
- **详情弹窗微缩风情实景**：在 `demo/art.js` 新增 4 家公司的动态 SVG 风情实景画（茅台镇赤水河、宜宾三江口、深圳湾金融海岸、顺德灯塔智造园），配山谷雾气、酿酒蒸汽、江面波光、帆船与风车动效。
- **全站文案去金融黑话**：统一为自然、克制的实业持有者口吻（不使用「董事长」及券商术语），优化 Hero 摘要（「今年落袋」「旗下酒厂 2 座 | 旗下银行 1 家 | 家电科技 1 家」）、弹窗经营账本与底栏标签（「实业 / 收钱 / 述职」）。
- **静态资源防缓存**：为 `demo/index.html` 与 `demo/app.js` 的 CSS/JS 引用增加 `?v=...` 版本参数。

### 文档与合规
- 更新 `README.md`，沉淀视觉规范、双美术体系、文案原则、Not-To-Do List 与文档索引。
- 更新 `产品脑暴.md`，补充可玩性互动功能池并新增「资产地图」构想。
- 更新 `legal.md`，补充合规边界与品牌元素审查提示。

---

## 2026-12-08 · `fbd8a12`

**Commit**：`init: Cash Cow product brainstorm, README, interactive Web Demo, and app-resource assets`

- **项目初始化**：建立仓库基础结构，输出 `README.md`、`产品脑暴.md`、`legal.md` 与 `app-resource/` 基础品牌资产。
- **交互式 Web Demo v1**：在 `demo/` 搭建零依赖原型（`index.html`、`styles.css`、`data.js`、`app.js`），以 2025 年报为基准内置贵州茅台、五粮液、招商银行、美的集团 4 家示范公司数据，实现盲盒架/清单切换、拖拽排序、公司详情弹窗、分红签收与年度述职基础流程。
