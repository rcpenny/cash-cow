# CASH COW · 「巴菲特 20 孔投资打孔卡」产品设计与技术方案

> 本文档是 CASH COW 核心仪式感与商业化闭环功能——**「巴菲特 20 孔打孔卡（20-Hole Punch Card）」**的完整产品设计（Product & UX）与全栈技术方案（Architecture, MySQL 8.0 DDL, REST API Contract & Frontend Integration）。
>
> 关联文档：[产品清单](../product-design.md) · [技术架构](../tech-design.md) · [视觉与交互规范](../ux-design.md) · [合规边界](../legal.md) · [下一步蓝图](../whats-next.md)

---

## 目录

- [一、产品设计（Product & UX Design）](#一产品设计product--ux-design)
  - [1.1 设计理念与核心规则总览](#11-设计理念与核心规则总览)
  - [1.2 0 → 20 孔全生命周期体验](#12-0--20-孔全生命周期体验)
  - [1.3 20 孔打孔卡视觉态与交互规范](#13-20-孔打孔卡视觉态与交互规范)
  - [1.4 合规边界与审核自检](#14-合规边界与审核自检)
- [二、技术方案（Technical Architecture & Contract）](#二技术方案technical-architecture--contract)
  - [2.1 架构原则：服务端唯一真相源与防篡改边界](#21-架构原则服务端唯一真相源与防篡改边界)
  - [2.2 打孔卡状态机与核心不变量](#22-打孔卡状态机与核心不变量)
  - [2.3 MySQL 8.0 数据表设计（001_init.sql）](#23-mysql-80-数据表设计001_initsql)
  - [2.4 完整 REST API 契约](#24-完整-rest-api-契约)
  - [2.5 统一错误码规范](#25-统一错误码规范)
  - [2.6 事务锁、并发安全与支付回调幂等性](#26-事务锁并发安全与支付回调幂等性)
  - [2.7 前端状态流转、组件落位与离线降级策略](#27-前端状态流转组件落位与离线降级策略)
- [三、后续脑暴与演进储备（Brainstorm / Future Backlog）](#三后续脑暴与演进储备brainstorm--future-backlog)

---

## 一、产品设计（Product & UX Design）

### 1.1 设计理念与核心规则总览

> **核心定位**：打孔卡不是冰冷的「付费墙」，而是用户从打开 App 第一秒起就建立的价值投资仪式感与温和纪律约束——**一生 20 个孔，打孔不可逆，加仓复投免费，删旧换新才需重买卡槽**。绝不做按月/按年制造续费焦虑的订阅制。

| 规则维度 | 精确口径 | 设计意图 |
| --- | --- | --- |
| **免费体验额度** | 默认赠送 **4 个免费卡槽**（4 次打孔机会） | 覆盖绝大多数价值投资者的核心重仓，零门槛感受实业展柜与分红复利 |
| **扩容买断档位** | **¥20 / 4 个卡槽**（一次性买断：`4 → 8 → 12 → 16 → 20` 槽封顶） | 清晰、克制、低心理负担；收入扣除成本后汇入 CASH COW 运营基金 |
| **展柜在柜上限** | 同时在柜公司数最多 **20 家**（`MAX_ACTIVE_SLOTS = 20`） | 严格呼应巴菲特 20 孔哲学，保持展柜的珍藏感与聚焦度 |
| **增减股数免耗孔** | 对已在柜公司的**加仓、分红复投、减仓**均不消耗打孔机会 | 鼓励长期拿住、持续攒股与分红再投入 |
| **10 秒封存等待与盲盒开箱** | 点击打孔后**无需二次确认**，直接拉起 `UnboxModal` 进入 **10 秒（10s）未拆封神秘盲盒等待封存期**（期间严禁提前露出公仔，可随时 `撤回 (Xs)` 返还该孔）；10 秒归零自动落印定格并炸开揭晓 3D 公仔惊喜 | 10 秒充分防手滑安全网 + 定格瞬间盲盒炸开揭晓的真实惊喜感 |
| **落印定格与永久印记** | 10 秒倒计时结束后该孔正式落印定格并开盒出公仔；此后移出公司会腾出展柜空位，但打孔卡上永久保留 **「已移出」** 灰孔印记，**不返还打孔次数** | 形成温和的「防手痒纪律约束」，让每次换股都值得深思 |
| **满 20 孔后换股** | 在柜已达 20 家时，需先移出一家旧公司腾出展柜位；若余孔为 0，需再购 **¥20 / 4 孔补孔包** 获得新打孔机会（展柜同时在柜上限仍锁定 20 家） | 拿得住的人一次买断用一辈子；高频换股者为每次换股付出温和的纪律成本 |
| **买入理由时间胶囊** | 打孔时可选填一句 **≤ 140 字** 的买入理由，封存在该孔记录中 | 在市场波动或用户准备移除该公司时翻出展示，提醒「当初为什么买下它」 |

---

### 1.2 0 → 20 孔全生命周期体验

```mermaid
flowchart TD
    S0["0 持仓冷启动\n空白牛皮纸 20 孔打孔卡"] -->|"搜索选公司 + 填股数 + 买入理由时间胶囊\n咔哒打下第 1 孔"| S1["Phase 1：未拆封神秘盲盒（10 秒等待封存期）\n轻晃蓄力（不露出公仔）+ 撤回 (Xs)"]
    S1 -->|"10 秒内点击撤回"| UNDO["撤销手滑录入\n返还此孔、不开盒"]
    UNDO --> S2["正常持仓周期（第 1–20 孔）\n加仓 / 分红复投 / 减仓均免耗孔"]
    S1 -->|"Phase 2：10 秒倒计时归零\n自动定格 + 炸开揭晓 3D 公仔"| S2
    S2 -->|"已定格想移出"| RM["温柔二次确认弹窗\n展示买入理由时间胶囊\n确认后永久留「已移出」印记（不返孔）"]
    RM --> S2
    S2 -->|"余孔归零（如加第 5 / 9 / 13 / 17 家）"| PAY["复古扩容买断弹窗\n¥20 一次性买断 +4 孔\n4→8→12→16→20 槽封顶"]
    PAY -->|"支付成功"| S2
    S2 -->|"在柜已满 20 槽仍想换股"| CAP["满 20 槽换股引导\n1. 先移出旧公司腾展位\n2. 若余孔=0 则购 ¥20/4 孔补孔包"]
    CAP --> RM
```

#### 阶段一：极简单屏首屏（0 持仓直见 4 个免费槽位）
- **当前 MVP 聚焦策略**：暂不引入底部多 Tab 导航栏，也不弹出遮挡式全屏引导弹窗。用户首次打开 App（新用户服务端默认初始化为 **0 持仓、4 个免费可用槽位**），**首屏即直接呈现复古牛皮纸「巴菲特 20 孔投资打孔卡」**，清晰高亮 4 个可点按的免费空槽（及 16 个待解锁暗孔），配巴菲特开场白：
  > *「如果一生只有 20 次投资机会，你会在第 1 个孔写下哪家公司？」*
- 顶栏提供轻量 **「重置为空白 4 孔」**（调用 `POST /api/v1/dev/reset?mode=empty`）入口，方便随时重演 0 → 4 孔冷启动体验。
- **添加第 1 孔（及后续任意空孔）的 2 步极简闭环**：
  1. **点按免费空槽（或「+ 打下一孔」）→ 唤起打孔录入面板（`PunchComposer`）**：
     - 通过顶部搜索框按**公司名称、别名、行业或股票代码**（如 `茅台` / `600519` / `00700`）实时检索严选名录并主动点选目标公司（**默认不预选任何公司**，防止手滑误打）；列表仅展示公司名、等宽股票代码与行业标签，**打孔前严格不展示任何公仔图片**，保留开盒盲盒悬念；
     - 输入持股数（**默认 `0` / 空值**，不预填演示数字；框内带 `股` 单位后缀并附 `100 股 / 500 股 / 1000 股` 快捷胶囊；强制校验 **`≥ 100 股`（1 手起）**，不足时展示温和提示 `至少 100 股（1 手起）`）；
     - 选填 **「投资备忘」**（附轻量 `选填` 标识，`placeholder`：*「为什么愿意拿它十年？」*，上限 140 字，输入后才显示字数计数，封存为该孔的时间胶囊）；
     - 底部主按钮在**已选公司且持股数 `≥ 100 股`** 前保持克制禁用态（动态提示 `选择一家公司` → `请填写至少 100 股` → 波普红激活 `打孔 · 公司名`）。
  2. **打孔直入两阶段盲盒仪式（10 秒封存等待 → 归零自动开盒）**：
     - 点击主按钮 **「咔哒 · 打下第 X 孔」** → 调用 `POST /api/v1/holdings/punch`；
     - **Phase 1（10 秒等待封存期）**：无额外二次确认，立刻收起录入面板并在首屏拉起 `UnboxModal` 展示 **未拆封的神秘盲盒**（轻晃蓄力动效，**严禁提前露出公仔图**）、`10s → 0s` 倒计时进度条与居中 **`撤回 (Xs)`** 按钮（隐藏「收下」按钮）；10 秒内点击撤回调用 `DELETE /api/v1/holdings/{companyId}?undo=true`，返还该孔且绝不开盒；
     - **Phase 2（倒计时归零自动开盒）**：10 秒倒计时归零瞬间自动落印定格，盲盒炸开配合彩屑动效揭晓 **3D 公仔惊喜**，展示 `已定格` 徽章与「收下」按钮；
     - 若用户在 10 秒结束前提前关闭 `UnboxModal`，首屏顶部自动浮现轻量 **10 秒反悔撤销胶囊条** 直至归零。

#### 阶段二：免费体验期（第 1–4 孔）与日常攒股
- 新用户首屏即拥有 4 个免费卡槽（`4 / 20`），足以安放核心重仓。
- **加仓 / 减仓（免耗孔）**：
  - 在打孔卡首屏点击任意「在柜已打孔」格子，打开 **孔位详情弹窗（`HoleDetailModal`）**，查看公仔、打孔日期、封存的「买入理由时间胶囊」，并支持 `+ / -` 或输入调整持股数（调用 `PATCH /api/v1/holdings/{companyId}/shares`）；
  - 界面显性标注 **「增减股数不消耗打孔机会」**，强化「买好公司后长期攒股」的正反馈；
  - 若用户在股数步进中试图将股数减至 `0`，前端不直接静默删掉公司，而是唤起「移出确认弹窗」（或 10 秒反悔期内唤起「撤销录入」），避免误减仓导致永久废孔。

#### 阶段三：两阶段盲盒仪式（10 秒封存等待 → 归零自动开盒）
- 任意一次新打孔成功，服务端均返回 `undoDeadline = punchedAt + 10 秒`。
- **打孔后两阶段流转（等待期绝不剧透公仔）**：
  1. **Phase 1（10 秒等待封存期，`remainingSec > 0`）**：
     - 打孔成功瞬间**不弹额外确认框**，立刻关闭录入面板并在首屏拉起 `UnboxModal`，展示 **未拆封的神秘盲盒**（轻晃蓄力，**严禁提前露出公仔图**）、`10s → 0s` 进度条与居中 **`撤回 (Xs)`** 按钮（不展示「收下」按钮）；
     - 10 秒内点击 `撤回 (Xs)` → 调用 `DELETE /api/v1/holdings/{companyId}?undo=true`，服务端校验 `now <= undoDeadline` 后彻底回滚该次打孔（移除持仓、删除该条 `punch_history`、返还 1 次打孔机会）并关闭 `UnboxModal`，公仔永不揭晓；
  2. **Phase 2（倒计时归零自动开盒，`remainingSec === 0`）**：
     - 10 秒倒计时归零瞬间该孔正式落印定格，**神秘盲盒自动炸开**配合彩屑动效呈现 **3D 公仔惊喜**，展示 `✓ 已永久落印定格` 与波普红 **`收下`** 按钮，隐藏撤回按钮；
  3. **首屏悬浮兜底胶囊**：若用户在 10 秒尚未结束时提前关闭 `UnboxModal`，首屏自动显示紧凑的悬浮倒计时撤销条，直至 10 秒结束自动消失。
- **孔位详情同步**：在 10 秒反悔期内点击该孔位，详情弹窗内同步显示 **「10 秒反悔期 · 剩余 X 秒」** 与撤销入口；定格后自动切换为常规「移出公司」流程。

#### 阶段四：删旧二次确认弹窗与永久「已移出」印记
- 当用户对**已定格（超过 10 秒反悔期）**的在柜公司点击「移出展柜」时，弹出复古牛皮纸风格的**温柔二次确认弹窗**：
  1. **买入理由时间胶囊回放**：
     - 若当初填写了 `buyReason`，以复古便签卡片展示：*「你在 YYYY-MM-DD 打下第 X 孔时写下：『……』」*；
     - 若未填写，展示：*「你在 YYYY-MM-DD 为它打下了人生第 X 孔，至今已陪伴你 X 天。」*
  2. **不可逆纪律告知（明确无歧义）**：
     > **「移出后展柜会腾出空位，但打孔卡上的第 X 孔会永久留下『已移出』印记（不返还打孔次数）。确定要告别这家实业吗？」**
  3. **双按钮**：主按钮为克制的 **「再拿一拿」**（钴蓝/纸白，默认视觉焦点），次按钮为 **「确认移出，留下印记」**（波普红描边）。
- 确认后调用 `DELETE /api/v1/holdings/{companyId}`（不带 `undo=true`），展柜空出位置，打孔卡对应孔位变为灰底删除线 **「已移出」** 状态。

#### 阶段五：¥20 / 4 孔扩容买断（4→8→12→16→20 封顶）与满 20 孔换股
- **场景 A · 扩充核心持仓（`totalPunchCapacity < 20`，如第 5 / 9 / 13 / 17 家）**：
  - 当 `remainingPunches === 0` 时，用户在名录点「加入展柜」或在总部点扩容按钮，弹出**复古打孔卡扩容买断弹窗**：
    - 展示当前进度（如 `4 → 8 槽`，距 20 槽封顶还剩 3 次扩容）；
    - 明确标价：**¥20 一次性买断 4 个卡槽（永久有效，非自动续费）**；
    - 透明说明去向：**「这笔支持在扣除必要成本后，将汇入 CASH COW 运营基金买入高股息股权，用股息长期维护 App」**；
    - 点击确认调用 `POST /api/v1/orders/punch-pack`。
- **场景 B · 满 20 槽封顶后换股（`activeCount === 20` 或 `totalPunchCapacity >= 20`）**：
  - 若 `activeCount === 20`：尝试添加新公司时提示「展柜已达 20 槽上限，请先移出一家旧公司腾出展位」，并提供快捷跳转至当前持仓列表；
  - 若已移出旧公司（`activeCount < 20`）但 `remainingPunches === 0`（`totalPunchCapacity >= 20`）：弹出「换股补孔包」弹窗——**¥20 补充 4 次打孔机会**（同时明确标注：展柜最多同时容纳 20 家公司，本次购买仅补充打孔机会，不突破 20 槽在柜上限）。

---

### 1.3 20 孔打孔卡视觉态与交互规范

> **设计规范单一真相源**：完整的五色品牌色板、三层中英双语字体体系（`Noto Serif SC` / `SF Pro + PingFang SC` / `SF Mono tabular-nums`）、Apple 级实体档案票券质感与定制 SVG 孔位/锁具工艺，均统一沉淀在 [**`ux-design.md`**](../ux-design.md) 中维护；本节仅约定 5 种孔位业务状态与交互映射：

| 孔位视觉态 | 条件 | 视觉样式 | 点击交互 |
| --- | --- | --- | --- |
| **① 在柜已打孔（10 秒反悔期）** | `active === true` 且 `now < undoDeadline` | 波普红实边深孔 + 钞票绿 SVG 圆环倒计时 + 简称 | 展开孔位详情卡片：代码、打孔日期、买入理由时间胶囊、**撤销倒计时（剩余 X 秒）按钮** |
| **② 在柜已打孔（已落印定格）** | `active === true` 且已超过 10 秒 | 波普红实边深孔 + 公司简称（前 2 字） | 展开孔位详情卡片：代码、打孔日期、买入理由时间胶囊、快捷调股/移出 |
| **③ 永久「已移出」印记** | `active === false` | 复古灰孔 + 红色斜线/删除线 + `已移出` 标签 | 展开历史纪念卡片：原公司代码、打孔日、移出日、当初的买入理由时间胶囊 |
| **④ 可用空孔** | `idx < totalPunchCapacity` 且未打孔 | 深海钴蓝虚线圆孔 + 编号（`01`–`20`）+ `可打孔` | 直接唤起「公司名录」或冷启动选股面板去打下一孔 |
| **⑤ 待解锁暗孔** | `idx >= totalPunchCapacity` 且 `< 20` | 浅牛皮纸压印虚孔 + 编号 + `待解锁` | 唤起「¥20 / 4 孔扩容买断弹窗」 |

---

### 1.4 合规边界与审核自检

严格对齐 [legal.md](../legal.md)：
1. **工具属性定位**：所有买断文案限定为「**个人持仓记录卡槽 / 数字化收藏展柜扩容**」，绝不表述为「荐股会员」「内参权限」或「收益增强服务」。
2. **明确非投资建议**：冷启动页与买入理由时间胶囊底部保留轻量提示——「买入理由仅作个人投资日记留存，不构成任何投资建议」。
3. **一次性买断透明定价**：清晰标注「¥20 一次性买断 4 个卡槽，无自动续费」，且严格遵守微信小程序虚拟支付合规规范（iOS 端若触发虚拟支付限制，上线前按微信平台最新规范做对应渠道/引导适配，本文档支付接口层已做 `wxpay` 抽象隔离）。
4. **隐私保护**：`buy_reason` 属于用户个人敏感笔记，仅归属当前 `openid` 私密存储，绝不进入任何公开统计或默认晒单分享图。

---

## 二、技术方案（Technical Architecture & Contract）

### 2.1 架构原则：服务端唯一真相源与防篡改边界

1. **服务端唯一真相源（Server-Authoritative）**：
   - 前端（Taro H5 / 微信小程序）只负责交互反馈、倒计时展示与本地缓存；
   - **所有打孔资格校验（`activeCount < 20`、`remainingPunches > 0`）、10 秒反悔窗口判定（以服务端 UTC/RFC3339 时钟为准）、不可逆「已移出」标记、买断订单入账均在 Go 后端锁/事务内完成**。
2. **`PUT /api/v1/state` 防篡改收口**：
   - 现有 `PUT /api/v1/state` 仅用于同步非财务/非配额的辅助偏好状态（如展柜拖拽重排已有公司、分红/回购签收、旅行奶牛出差与明信片、奥马哈金库生活账单）。
   - **安全不变量**：`PUT /api/v1/state` 在服务端**必须忽略客户端传入的 `purchasedBatches` 与 `punchHistory`**，并拒绝通过 `PUT /api/v1/state` 凭空增删 `order` 中的公司集合（仅允许对当前已在柜的 `order` 做重排）。任何持仓增删、股数变更、卡槽购买必须走下方专属 REST 接口。
3. **存储双轨兼容**：
   - 本地开发继续支持 `LocalJSONStore`（`backend/internal/store/local_json.go`），通过 `sync.Mutex` 保证单用户读写原子性；
   - 生产上云无缝切至 MySQL 8.0（InnoDB 事务 + `SELECT ... FOR UPDATE` 行锁），严格遵守 [tech-design.md](../tech-design.md) 全 `DECIMAL` 精度红线。

---

### 2.2 打孔卡状态机与核心不变量

#### 单个孔位生命周期状态机

```mermaid
stateDiagram-v2
    [*] --> Available: 免费 4 孔 / 购买 ¥20 扩容包(+4)
    Available --> ActiveGrace: POST /api/v1/holdings/punch\n分配 holeIndex, 记录 buyReason\nundoDeadline = punchedAt + 10s\nPhase 1：未拆封神秘盲盒 + 10s 倒计时（不露公仔）
    ActiveGrace --> Available: DELETE /holdings/{id}?undo=true\n(服务端校验 now <= undoDeadline)\n删除记录并返还 1 次打孔机会，永不开盒
    ActiveGrace --> ActiveSealed: 10 秒倒计时自然归零\nPhase 2：自动落印定格 + 盲盒炸开揭晓 3D 公仔
    ActiveSealed --> RetiredPermanent: DELETE /holdings/{id}\nactive=false, 记录 removedAt\n腾出展柜位，不返还孔数
    RetiredPermanent --> [*]
```

#### 服务端必须恒成立的 5 条核心不变量
1. **在柜上限**：`0 <= activeCount <= 20`（`activeCount == len(order)`）。
2. **孔数守恒**：`totalPunchCapacity = 4 + purchasedBatches * 4`；`totalPunchesUsed = len(punchHistory)`；`remainingPunches = max(0, totalPunchCapacity - totalPunchesUsed)`；正常打孔前必有 `remainingPunches >= 1`。
3. **同公司在柜唯一性**：同一 `companyId` 在 `order` 中最多出现 1 次，且在 `punchHistory` 中最多有 1 条 `active == true` 记录（若历史曾移出过该公司，再次买入会消耗 1 个新孔并新增 1 条 `active == true` 记录，旧的 `active == false` 印记永久保留）。
4. **撤销时间单调性**：仅当 `record.Active == true && !now.After(record.UndoDeadline)` 时允许 `?undo=true`；超过 10 秒后一律返回 `409 UNDO_WINDOW_EXPIRED`。
5. **股数调整零耗孔**：`PATCH /api/v1/holdings/{companyId}/shares` 绝不修改 `punchHistory` 与 `purchasedBatches`，且要求 `shares > 0`。

---

### 2.3 MySQL 8.0 数据表设计（`001_init.sql`）

用户层当前聚焦最精简的核心 3 张表——**用户表（`users`）**、**持仓表（`user_holdings`）** 与 **打孔表（`punch_history`）**，直接定义在 [`backend/migrations/001_init.sql`](../backend/migrations/001_init.sql) 中（严格遵循全 `DECIMAL` 精度红线；支付订单表与审计流水表待后续接入真实微信支付上线阶段再按需引入）：

```sql
-- CASH COW · MySQL 8.0 用户层核心 3 表（节选自 backend/migrations/001_init.sql）

-- 3. 用户层：用户表（基础信息与 20 孔打孔卡额度）
CREATE TABLE IF NOT EXISTS users (
  openid             VARCHAR(64)    PRIMARY KEY,
  unionid            VARCHAR(64)    NULL,
  purchased_batches  INT            NOT NULL DEFAULT 0 COMMENT '已购买的 ¥20/4槽 批次',
  vault_spent_cny    DECIMAL(16, 2) NOT NULL DEFAULT 0.00,
  created_at         DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at         DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. 用户层：持仓表（当前实时持仓与展柜排序）
CREATE TABLE IF NOT EXISTS user_holdings (
  openid        VARCHAR(64)    NOT NULL,
  company_id    VARCHAR(32)    NOT NULL,
  shares        DECIMAL(20, 4) NOT NULL,
  sort_order    INT            NOT NULL DEFAULT 0,
  buy_reason    VARCHAR(280)   NOT NULL DEFAULT '' COMMENT '买入理由时间胶囊（≤140字）',
  punched_at    DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '最近一次打孔时间（UTC）',
  undo_deadline DATETIME       NULL COMMENT '10 秒反悔撤销截止时间（UTC）',
  created_at    DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (openid, company_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 5. 用户层：打孔表（巴菲特 20 孔投资打孔卡不可逆记录）
CREATE TABLE IF NOT EXISTS punch_history (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  openid        VARCHAR(64)     NOT NULL,
  hole_index    INT             NOT NULL DEFAULT 0 COMMENT '用户维度 1-based 打孔序号（1..20+）',
  company_id    VARCHAR(32)     NOT NULL,
  company_code  VARCHAR(24)     NOT NULL,
  company_name  VARCHAR(64)     NOT NULL,
  buy_reason    VARCHAR(280)    NOT NULL DEFAULT '' COMMENT '打孔时封存的买入理由时间胶囊（≤140字）',
  punched_date  DATE            NOT NULL,
  punched_at    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '精确打孔时间（UTC）',
  undo_deadline DATETIME        NULL COMMENT '10 秒反悔撤销截止时间（UTC）',
  is_active     TINYINT(1)      NOT NULL DEFAULT 1 COMMENT '0 表示已移出但孔不可逆',
  removed_at    DATETIME        NULL COMMENT '常规移出时间（is_active=0 时有值）',
  created_at    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_punches (openid, created_at),
  INDEX idx_user_company_active (openid, company_id, is_active),
  INDEX idx_user_hole (openid, hole_index)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

---

### 2.4 完整 REST API 契约

> **公共约定**
> - **鉴权**：除 `GET /api/v1/health` 与 `POST /api/v1/webhooks/wxpay` 外，所有接口走 `middleware.Auth`（生产环境读取 `X-WX-OPENID`，本地开发读取 `X-Dev-OpenID` 或默认测试 OpenID）。
> - **编码与时间格式**：JSON 统一使用 `camelCase` 字段名（微信支付回调原文遵循微信官方 `snake_case`）；时间戳统一使用 ISO-8601 / RFC3339（如 `"2026-12-13T06:30:00Z"`）；日期使用 `"YYYY-MM-DD"`。
> - **数据结构统一**：所有核心读写响应均携带最新 `state`（`UserGroupState`）与 `punchCard`（`PunchCardSummary`）对象，前后端围绕统一契约演进。

#### 公共数据结构：`PunchRecord` 与 `PunchCardSummary`

```json
// PunchRecord（punchHistory 数组元素）
{
  "holeIndex": 5,
  "companyId": "cypc",
  "code": "600900.SH",
  "name": "长江电力",
  "date": "2026-12-13",
  "active": true,
  "buyReason": "长江水电天然印钞机，分红承诺稳定",
  "punchedAt": "2026-12-13T06:30:00Z",
  "undoDeadline": "2026-12-13T06:30:10Z",
  "removedAt": ""
}
```

```json
// PunchCardSummary（挂在响应的 punchCard 字段）
{
  "maxActiveSlots": 20,
  "freeSlots": 4,
  "packSize": 4,
  "packPriceCny": 20,
  "undoWindowSeconds": 10,
  "activeCount": 4,
  "totalPunchesUsed": 4,
  "purchasedBatches": 0,
  "totalPunchCapacity": 4,
  "cabinetSlotCap": 4,
  "remainingPunches": 0,
  "needsOnboarding": false,
  "canBuyPack": true,
  "buyPackMode": "expand"
}
```
> `cabinetSlotCap = min(20, totalPunchCapacity)`；`buyPackMode` 枚举：`"expand"`（`totalPunchCapacity < 20`）| `"refill"`（`totalPunchCapacity >= 20 && remainingPunches == 0`）| `"not_needed"`（`totalPunchCapacity >= 20 && remainingPunches > 0`）；`canBuyPack = buyPackMode !== "not_needed"`。

---

#### 1. `GET /api/v1/bootstrap` — 初始化与打孔卡状态拉取

- **响应 `200 OK`**：在现有 `UserGroupState` 全部字段基础上，新增 `punchCard` 汇总对象（以及每条 `punchHistory` 的扩展字段）：
```json
{
  "openId": "dev-openid-local",
  "order": ["moutai", "wuliangye", "cmb", "midea"],
  "holdings": { "moutai": 900, "wuliangye": 5000, "cmb": 15000, "midea": 3000 },
  "signedChecks": [],
  "signedBuybacks": [],
  "readEvents": [],
  "purchasedBatches": 0,
  "punchHistory": [
    {
      "holeIndex": 1,
      "companyId": "moutai",
      "code": "600519.SH",
      "name": "贵州茅台",
      "date": "2025-01-01",
      "active": true,
      "buyReason": "赤水河核心产区护城河，长期自由现金流极强",
      "punchedAt": "2025-01-01T00:00:00Z",
      "undoDeadline": "2025-01-01T00:00:10Z"
    }
  ],
  "awayMap": {},
  "postcards": [],
  "vaultSpent": 0,
  "lifeBills": [],
  "updatedAt": "2026-12-13T06:30:00Z",
  "punchCard": {
    "maxActiveSlots": 20,
    "freeSlots": 4,
    "packSize": 4,
    "packPriceCny": 20,
    "undoWindowSeconds": 10,
    "activeCount": 4,
    "totalPunchesUsed": 4,
    "purchasedBatches": 0,
    "totalPunchCapacity": 4,
    "cabinetSlotCap": 4,
    "remainingPunches": 0,
    "needsOnboarding": false,
    "canBuyPack": true,
    "buyPackMode": "expand"
  }
}
```

---

#### 2. `POST /api/v1/holdings/punch` — 打孔新增持仓公司

- **请求 Body**：
```json
{
  "companyId": "cypc",
  "shares": 10000,
  "buyReason": "长江水电天然印钞机，看中长期分红承诺",
  "code": "600900.SH",
  "name": "长江电力"
}
```
  - `companyId`（必填）：优先匹配服务端严选名录 `CatalogMeta`（当前内置 8 家）；若 `companyId` 不在默认名录中，仅当同时显式提供非空 `code` 与 `name` 时允许作为扩展标的录入（支持未来名录扩充及满 20 槽上限集成测试），否则返回 `400 UNKNOWN_COMPANY`。
  - `shares`（必填）：必须为 `≥ 100` 的整数（1 手起）；若省略或 `< 100`（含 `0`）一律返回 `400 INVALID_SHARES`（`"持股数至少为 100 股（1 手起）"`），不自动回填默认值。
  - `buyReason`（选填）：对应前端「投资备忘」，自动 `TrimSpace`，若超过 140 Unicode 字符返回 `400 BUY_REASON_TOO_LONG`。
- **服务端事务逻辑**：
  1. 锁用户记录；
  2. 校验 `companyId` 合法且不在当前 `order` 中（否则 `409 ALREADY_IN_CABINET`）；
  3. 校验 `len(order) < 20`（否则 `409 MAX_ACTIVE_SLOTS_REACHED`）；
  4. 校验 `remainingPunches > 0`（否则 `402 NO_REMAINING_PUNCHES`）；
  5. 分配 `holeIndex = len(punchHistory) + 1`，计算 `punchedAt = now`、`undoDeadline = now + 10s`；
  6. 写入 `user_holdings` 与 `punch_history(is_active=1)`；
  7. 提交并返回。
- **响应 `200 OK`**：
```json
{
  "punched": {
    "holeIndex": 5,
    "companyId": "cypc",
    "code": "600900.SH",
    "name": "长江电力",
    "date": "2026-12-13",
    "active": true,
    "buyReason": "长江水电天然印钞机，看中长期分红承诺",
    "punchedAt": "2026-12-13T06:30:00Z",
    "undoDeadline": "2026-12-13T06:30:10Z"
  },
  "punchCard": { "...PunchCardSummary..." },
  "state": { "...UserGroupState..." }
}
```

---

#### 3. `DELETE /api/v1/holdings/{companyId}` — 移出公司（含 10 秒反悔撤销）

- **路径参数**：`companyId`（如 `cypc`）
- **查询参数**：`undo`（选填，`"true"` 时走 10 秒反悔撤销分支；其他或省略走常规移出分支）
- **服务端事务逻辑**：
  - 校验 `companyId` 当前在 `order` 中（否则 `404 HOLDING_NOT_FOUND`）；
  - 查找该 `companyId` 最新一条 `active == true` 的 `punchHistory` 记录：
    - **当 `undo=true`**：
      - 校验 `undoDeadline` 存在且 `now <= undoDeadline`（否则返回 `409 UNDO_WINDOW_EXPIRED`）；
      - 从 `order` 移除 `companyId`，置 `holdings[companyId] = 0`，清理 `awayMap[companyId]`；
      - 删除该条 `punchHistory` 记录，并将剩余记录的 `holeIndex` 保持连续（`1..len`）；
      - **返还 1 次打孔机会**。
    - **当常规移出（`undo != true`）**：
      - 从 `order` 移除 `companyId`，置 `holdings[companyId] = 0`，清理 `awayMap[companyId]`；
      - 将该条 `punchHistory` 标记为 `active = false`、`removedAt = now`、`undoDeadline = ""`；
      - **不返还打孔机会**，永久留下「已移出」印记。
- **响应 `200 OK`**：
```json
{
  "companyId": "cypc",
  "undone": true,
  "refundedPunch": true,
  "punchCard": { "...PunchCardSummary..." },
  "state": { "...UserGroupState..." }
}
```

---

#### 4. `PATCH /api/v1/holdings/{companyId}/shares` — 增减股数 / 分红复投（免耗孔）

- **路径参数**：`companyId`
- **请求 Body**：
```json
{
  "shares": 1200,
  "source": "manual"
}
```
  - `shares`（必填）：必须为正整数（`> 0`）；若 `<= 0` 返回 `400 INVALID_SHARES`（避免减仓误删触发永久留孔）。
  - `source`（选填）：`"manual"`（默认）或 `"reinvest"`（奥马哈金库分红复投）。
- **服务端事务逻辑**：
  1. 校验 `companyId` 在当前 `order` 中（否则 `404 HOLDING_NOT_FOUND`）；
  2. 计算 `deltaShares = shares - oldShares`；
  3. 更新 `user_holdings.shares = shares`；
  4. **绝不触碰 `punch_history` 与 `purchased_batches`**。
- **响应 `200 OK`**：
```json
{
  "companyId": "moutai",
  "shares": 1200,
  "deltaShares": 300,
  "source": "manual",
  "punchCard": { "...PunchCardSummary..." },
  "state": { "...UserGroupState..." }
}
```

---

#### 5. `POST /api/v1/orders/punch-pack` — 创建 ¥20 / 4 孔买断订单

- **请求 Body**：
```json
{
  "batches": 1,
  "mockPay": true
}
```
  - `batches`（选填）：默认 `1`，当前仅允许 `1`（防止单次误扣多倍金额）。
  - `mockPay`（选填）：仅当服务端配置允许本地模拟支付（如 `ALLOW_MOCK_PAY=true`）时生效；生产环境强制忽略，走微信支付 v3 JSAPI 预下单。
- **服务端校验逻辑**：
  1. 计算 `buyPackMode`：
     - 若 `totalPunchCapacity < 20` → `packMode = "expand"`（4→8→12→16→20 扩容）；
     - 若 `totalPunchCapacity >= 20 && remainingPunches == 0` → `packMode = "refill"`（满 20 孔封顶后换股补孔）；
     - 若 `totalPunchCapacity >= 20 && remainingPunches > 0` → 拒绝下单，返回 `409 PUNCHES_STILL_AVAILABLE`。
  2. 生成全局唯一 `outTradeNo`（如 `CC20261213063000a1b2c3`）。
  3. **本地模拟模式（`mockPay == true` 且环境允许，当前阶段直接落库 `users` 表）**：
     - 事务内直接累加 `users.purchased_batches += 1`；
     - 返回 `status: "mock_paid"` + 最新 `punchCard` + `state`。
  4. **微信支付 v3 模式（`mockPay == false` 或生产环境，待真实支付上线时引入独立订单表持久化）**：
     - 保持 `status = "pending"`，返回微信支付 JSAPI 调起参数 `wxPayParams`（待客户端拉起 `wx.requestPayment` 后由 `/api/v1/webhooks/wxpay` 回调更新 `users.purchased_batches`）。
- **响应 `200 OK`（本地 mock 模式）**：
```json
{
  "outTradeNo": "CC20261213063000a1b2c3",
  "status": "mock_paid",
  "packMode": "expand",
  "batches": 1,
  "amountCny": 20,
  "punchCard": { "...PunchCardSummary..." },
  "state": { "...UserGroupState..." }
}
```
- **响应 `200 OK`（微信支付 v3 待支付模式）**：
```json
{
  "outTradeNo": "CC20261213063000a1b2c3",
  "status": "pending",
  "packMode": "expand",
  "batches": 1,
  "amountCny": 20,
  "wxPayParams": {
    "timeStamp": "1797143400",
    "nonceStr": "9f8e7d6c5b4a",
    "package": "prepay_id=wx_stub_prepay_id",
    "signType": "RSA",
    "paySign": "stub_signature"
  },
  "punchCard": { "...PunchCardSummary..." }
}
```

---

#### 6. `POST /api/v1/webhooks/wxpay` — 微信支付 v3 异步回调（幂等入账）

- **鉴权**：不走 `X-WX-OPENID`；通过微信支付 v3 签名校验（本地开发可通过 `WXPAY_VERIFY_SIGNATURE=false` 跳过真实平台证书验签以便单测/联调）。
- **请求 Body**（解密后的交易通知对象，兼容测试直传明文与微信标准字段）：
```json
{
  "out_trade_no": "CC20261213063000a1b2c3",
  "transaction_id": "4200002410202612139876543210",
  "trade_state": "SUCCESS",
  "amount": {
    "total": 2000,
    "currency": "CNY"
  }
}
```
- **服务端幂等事务逻辑**：
  1. 校验必填字段 `out_trade_no`、`transaction_id`、`trade_state == "SUCCESS"`；
  2. 加锁查询待支付订单；若不存在返回 `404 ORDER_NOT_FOUND`；
  3. **幂等检查**：
     - 若订单已为 `paid` 或该 `transaction_id` 已完成入账 → **直接返回 `200 OK`（`alreadyProcessed: true`），绝不重复累加 `users.purchased_batches`**；
  4. 校验金额：`amount.total == int(order.amountCny * 100)`（2000 分），不一致返回 `400 AMOUNT_MISMATCH`；
  5. 标记订单已支付，事务内累加 `users.purchased_batches += order.batches` 并返回 `200 OK`。（注：当前阶段用户层仅保留 `users` / `user_holdings` / `punch_history` 三张表，本地开发由后端存储层维护订单幂等状态；正式接入微信支付上线时再引入独立订单/流水表。）
- **响应 `200 OK`**：
```json
{
  "code": "SUCCESS",
  "message": "OK",
  "outTradeNo": "CC20261213063000a1b2c3",
  "alreadyProcessed": false
}
```

---

#### 7. `POST /api/v1/dev/reset` — 开发/演示重置（默认重置为空白 4 孔）

- **查询参数**：`mode`（选填：`empty` 默认，重置为 **0 持仓、0 已打孔、4 免费孔**，直达首屏 4 个免费槽位；`demo` 重置为 4 家示例持仓）。
- **响应 `200 OK`**：返回重置后的 `UserGroupState`（含 `punchCard`）。

---

### 2.5 统一错误码规范

所有非 `2xx` 响应统一返回：
```json
{
  "code": "NO_REMAINING_PUNCHES",
  "error": "当前打孔机会已用完，¥20 可买断 4 个卡槽"
}
```

| HTTP 状态码 | `code` | 触发场景 | 前端处理建议 |
| --- | --- | --- | --- |
| `400` | `INVALID_REQUEST` | JSON 格式错误或缺少必填参数 | 轻提示错误文案 |
| `400` | `UNKNOWN_COMPANY` | `companyId` 不在严选名录中 | 提示名录未收录 |
| `400` | `INVALID_SHARES` | `POST /punch` 传入 `shares < 100`（含 `0`/省略），或 `PATCH /shares` 传入 `shares <= 0` | 打孔时提示「至少 100 股（1 手起）」；调仓归零时引导使用「移出公司」或「撤销录入」 |
| `400` | `BUY_REASON_TOO_LONG` | `buyReason` 超过 140 字 | 高亮字数提示 |
| `400` | `AMOUNT_MISMATCH` | 微信支付回调金额与订单不一致 | 记录告警，不入账 |
| `401` | `UNAUTHORIZED` | 缺少 `X-WX-OPENID` | 触发重新鉴权 |
| `402` | `NO_REMAINING_PUNCHES` | `remainingPunches <= 0` 时尝试打孔 | 自动弹出「¥20 / 4 孔扩容买断弹窗」 |
| `404` | `HOLDING_NOT_FOUND` | 对不在柜公司执行移出/改股 | 刷新 `bootstrap` 同步状态 |
| `404` | `ORDER_NOT_FOUND` | 回调的 `out_trade_no` 不存在 | 返回 404 |
| `409` | `ALREADY_IN_CABINET` | 对已在柜公司重复打孔 | 提示已在展柜，引导直接调整股数（不耗孔） |
| `409` | `MAX_ACTIVE_SLOTS_REACHED` | 在柜已满 20 家时尝试打孔 | 弹出「满 20 槽换股引导」，先移旧再打新 |
| `409` | `UNDO_WINDOW_EXPIRED` | 超过 10 秒反悔期后请求 `?undo=true` | 提示已落印定格，切换为常规移出二次确认弹窗 |
| `409` | `PUNCHES_STILL_AVAILABLE` | 已满 20 槽且仍有余孔时重复购买补孔包 | 提示当前仍有可用打孔机会，无需重复购买 |

---

### 2.6 事务锁、并发安全与支付回调幂等性

1. **防并发超打（Double-Punch Race）**：
   - **MySQL 8.0**：所有写操作（`punch` / `delete` / `shares` / `order` / `wxpay webhook`）均在 `BEGIN ... COMMIT` 事务内首先执行 `SELECT purchased_batches FROM users WHERE openid = ? FOR UPDATE`，将同一用户的打孔、移出、扩容串行化，彻底杜绝并发双击导致突破 20 槽或扣成负孔。
   - **LocalJSONStore（本地开发）**：在 `Store` 层暴露带回调的原子事务方法（如 `UpdateUser(openID, fn)`），在单把互斥锁内完成「读取 → 校验 → 修改 → 原子落盘（tmp + rename）」，确保 `go test -race ./...` 零数据竞争。
2. **微信支付回调幂等性**：
   - 逻辑层：回调事务中按 `out_trade_no` 与 `transaction_id` 双重幂等查重，已处理直接返回 `200 SUCCESS`（符合微信支付 v3 重复投递重试机制，避免无限重发），绝不重复累加 `users.purchased_batches`；
   - 演进预留：当前 MySQL 用户层仅保留 `users`、`user_holdings`、`punch_history` 3 张核心表；正式接入微信支付生产环境时，再新增独立支付订单表并对 `transaction_id` 加 `UNIQUE` 约束。
3. **10 秒反悔时钟一致性**：
   - `punchedAt` 与 `undoDeadline` 均由 Go 后端 `time.Now().UTC()` 生成与校验，绝不信任客户端本地系统时间；前端倒计时仅作展示参考，最终以服务端校验为准。

---

### 2.7 前端状态流转、组件落位与离线降级策略

#### 1. Store（`frontend/src/store/GroupContext.tsx`）极简收口
- **核心状态**：
  - `order` / `holdings` / `purchasedBatches` / `punchHistory` / `punchCard`（在线时以服务端为准，新用户默认 0 持仓 + 4 个免费可用槽位；离线时按相同公式本地兜底）；
  - `showComposer: boolean`（驱动点击空槽/「+ 打下一孔」打开的打孔录入弹层）；
  - `selectedHoleIndex: number | null`（驱动点击已打孔位打开的孔位详情/历史纪念弹层）；
  - `pendingRemoveId: CompanyId | null`（驱动温柔二次确认弹窗）；
  - `showPackModal: boolean`（驱动复古 ¥20 / 4 孔扩容买断弹窗）；
  - `unboxId` / `unboxPhase`（驱动打孔后立即触发的首屏 Toy 拆封动画）。
- **写操作直连后端（带离线降级）**：
  - `addCompany(id, opts?: { shares?: number; buyReason?: string })` → 在线时 `POST /api/v1/holdings/punch`，用服务端返回的 `state` + `punchCard` 覆盖本地状态，若返回 `402 NO_REMAINING_PUNCHES` 自动打开 `showPackModal`；离线时走本地等价逻辑并写入本地 `undoDeadline = now + 10s`。打孔成功后**无额外二次确认**，直接关闭录入面板并在首屏拉起 `UnboxModal` 进入 **Phase 1（10 秒未拆封神秘盲盒等待封存期）**，倒计时归零自动进入 **Phase 2（炸开揭晓 3D 公仔）**。
  - `removeCompany(id, opts?: { undo?: boolean })` → 在线时 `DELETE /api/v1/holdings/${id}${undo ? '?undo=true' : ''}`；撤销时立即关闭 `UnboxModal`（或首屏悬浮撤销条）并返还该孔、永不开盒；若服务端返回 `409 UNDO_WINDOW_EXPIRED`，自动切为常规移出确认提示。
  - `setShares(id, shares)` / `stepShares` → 在线时 `PATCH /api/v1/holdings/${id}/shares`；当 `stepShares` 结果 `<= 0` 时，不静默删公司，改为唤起移出/撤销确认。
  - `buyPunchPack()` → 在线时 `POST /api/v1/orders/punch-pack`（本地传 `{ batches: 1, mockPay: true }`），收到 `mock_paid` 后立即更新 `purchasedBatches` 与 `punchCard` 并关闭弹窗。

#### 2. 极简单屏 MVP UI 组件落位
- `PunchCardHome`（唯一主屏，无底部多 TabBar）：
  - 顶部品牌头 + 「重置为空白 4 孔」快捷入口；
  - 复古牛皮纸 `4×5` 打孔卡（清晰区分 5 种孔位态：10 秒反悔期、已落印定格、永久「已移出」、免费/可用空槽、待解锁暗孔），首屏默认直接高亮 4 个免费可点按空槽；
  - 悬浮 10 秒撤销胶囊：若用户在 10 秒反悔期结束前提前关闭 `UnboxModal`，在首屏轻量悬浮展示剩余秒数与撤销入口，归零后自动消失。
- `PunchComposerModal`（盲盒保密搜索选股面板）：点击任意可用空槽打开，**默认不预选公司**；顶部提供 Apple 风格搜索框，支持按**公司名称、别名、行业与股票代码**（如 `茅台` / `600519` / `00700`）实时过滤严选名录，以发丝分隔纵向列表展示公司名、等宽股票代码与行业标签，**打孔前严格不展示任何公仔图片**；下方持股数默认 `0`（带 `股` 后缀与 `100/500/1000 股` 快捷胶囊，校验 `≥ 100 股`）并配温暖文案 **「投资备忘」**（`选填`，placeholder `为什么愿意拿它十年？`，输入时才展示 `X/140` 计数）；主按钮在选好公司且 `≥ 100 股` 后才激活，点击直接落孔并进入两阶段盲盒仪式。
- `UnboxModal`（两阶段盲盒开箱：10 秒封存等待 → 归零自动开盒）：
  - **Phase 1（10 秒等待封存期，`remainingSec > 0`）**：展示未拆封神秘盲盒（轻晃蓄力动效，**严禁提前露出公仔图**）、`10s → 0s` 倒计时进度条与居中 **`撤回 (Xs)`** 按钮（隐藏「收下」）；10 秒内点撤回直接返还孔位、不开盒；
  - **Phase 2（倒计时归零自动开盒）**：10 秒结束自动落印定格，盲盒炸开配合彩屑动效呈现 3D 公仔惊喜，显示 `已定格` 与波普红 `收下` 按钮。
- `HoleDetailModal`（孔位详情 / 历史纪念弹窗）：
  - 点击在柜已打孔格子：展示公仔、打孔日期、买入理由时间胶囊、`+/-` 调股数（标注「增减股数不消耗打孔机会」）、10 秒反悔撤销入口或「移出公司」按钮；
  - 点击「已移出」灰孔：展示历史纪念卡（原公司、打孔日、移出日、当初的买入理由时间胶囊）。
- `RemoveConfirmModal`（温柔二次确认弹窗）：展示该孔的「买入理由时间胶囊」、打孔日期与永久「已移出」不可逆告知。
- `PunchPackModal`（¥20 / 4 孔买断弹窗）：点击待解锁暗孔或余孔归零时打开，区分「扩容模式 `4→8→12→16→20`」与「满 20 孔换股补孔模式」，附 CASH COW 运营基金透明说明。

---

## 三、后续脑暴与演进储备（Brainstorm / Future Backlog）

> 为保证现阶段产品体验极度聚焦于**「进入 App 直见 4 个免费槽位 → 打孔 → 10 秒封存等待 + 归零自动开盒 → 攒股/移出/扩容」**这一核心闭环，以下已探索过的周边玩法与扩展视图暂从前端 MVP 代码中移除，统一沉淀于本章节作为后续版本的演进储备：

1. **实业展柜与 3D 盲盒架（`CabinetGrid`）**：波普钴蓝烤漆盲盒展柜、双端拖拽排序、戳一戳公仔冒泡实业汇报台词、列表/展柜视图切换。
2. **中国实业版图手绘地图（`Atlas` / `ChinaAtlasMap`）**：按持仓点亮各城市迷你 3D 公仔坐标钉与实业航线，点击据点进入实景巡视。
3. **实景微缩巡视舞台与实物库存陈列（`FactorySheet`）**：茅台镇赤水河、三峡大坝、顺德灯塔工厂等微缩风情实景、可视化酒架/空调货架、「加一点试试」滑块预览与企业经营账本。
4. **奥马哈金库（分红资本配置沙盘）**：年度现金分红签收红章动画、用分红复投增持名下公司（免耗孔）、自定义生活账单并用分红承包盖「已买单」红章。
5. **旅行奶牛自主惊喜系统（`Travel Cow`）**：公仔自主背行囊出门打工并在展柜留手绘便利贴纸条、掉落实业明信片与双公仔跨城串门 SSR 合照图鉴、结合公开财报/公告的懒计算情报调度。
6. **集团经营动态时间线与回购战报**：分红派息、回购注销增厚通知单（钴蓝盖章）、公开经营大事件三合一按时间倒序展示。
7. **历年致股东信封存与晒单海报**：按自然年不可变封存持仓与分红快照（`Annual Shareholder Letters`）、隐藏金额仅展示实业版图的社交晒单长图，以及独立支付订单/审计流水表。
