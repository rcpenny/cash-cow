# OAKTREE CLUB · 测试、验收与质量门禁规范

> 测试与自动化验收唯一出处。核心原则：**每踩过一次坑，直接固化进静态 Linter 或非同义反复的自动化测试里。**

---

## 一、一键全栈门禁（PR 合并前必跑）

```bash
bash scripts/verify.sh
```

按顺序执行 **6 个阶段**，任一失败立即中止：

| 阶段 | 命令 | 验证内容 |
| :---: | --- | --- |
| **1/6** | `cd backend && go vet ./...` | Go 静态分析与逻辑缺陷检查 |
| **2/6** | `cd backend && go test -race -count=1 ./...` | 全量 Go 单元测试 + 全链路 E2E 契约测试（开启 `-race` 并发竞争检测，无缓存） |
| **3/6** | `cd frontend && npm run typecheck` | TypeScript 严格类型检查（`tsc --noEmit`） |
| **4/6** | `cd frontend && npm run test` | 前端领域单测（`frontend/scripts/domain.test.mjs`） |
| **5/6** | `cd frontend && npm run build:weapp` | 微信小程序生产构建 |
| **6/6** | `node scripts/lint-invariants.mjs` | 9 条结构化静态不变量 Linter（精确到 `file:line`） |

---

## 二、9 条结构化静态不变量（`scripts/lint-invariants.mjs`）

1. **`no-inline-svg`**：禁止 `frontend/src/` 与 `dist/weapp/**/*.wxml` 出现内联 `<svg>`（统一走 `svgToDataUri` + `<Image>`）。
2. **`no-bare-child-pseudo`**：禁止 CSS / WXSS 中出现裸 `:first-child` / `:last-child` / `:nth-child` 子伪类选择器（防止微信 `wcsc` 报错）。
3. **`no-comma-formatted-shares`**：禁止前后端对股数使用千分位逗号，全站股数统一纯数字展示（如 `5000股`）。
4. **`catalog-single-source`**：21 家核心公司四端强一致——`backend/internal/model/types.go`、`backend/sql/seeds/dev_seed.sql`、`frontend/src/components/PixelCowIcon.tsx`、`frontend/src/domain/calculator.ts`（`formatOwnerOutputLine`）。
5. **`weapp-bundle-budget`**：`frontend/dist/weapp` 整包严格控制在 **1024 KB 以内**（当前约 **467 KB**，远低于微信 2 MB 主包红线）。
6. **`project-config-appid`**：确保 `frontend/project.config.json` 保持 `"touristappid"`，防止误提交个人/测试 AppID。
7. **`weapp-safe-area-bottom`**：检查 `frontend/src/styles/*.css` 中底部浮空 Dock / 主滚动容器 / 抽屉滚动容器样式必须包含 `env(safe-area-inset-bottom)`，防止 iPhone 全面屏 Home Bar 遮挡。
8. **`no-bare-fr-grid-tracks`**：检查 `frontend/src/styles/*.css` 中多列 `grid-template-columns` 禁止出现未包裹 `minmax(0, ...)` 的裸 `fr` 轨道，防止 375px 小屏被大数字撑破。
9. **`no-dead-user-api-routes`**：静态解析 `backend/internal/handler/api.go` 中 `RegisterRoutes` 注册的所有用户端路由（排除 `/api/v1/health` 与管理端 `/api/v1/admin/*`、`/admin/*`），逐一校验在 `frontend/src/` 中均有实际调用，自动拦截遗留死 API。

---

## 三、自动化测试矩阵

- **后端（`backend/`）**：
  - `internal/handler/e2e_test.go`：全生命周期 E2E 契约测试（`httptest.NewServer` + `t.TempDir()`，覆盖健康检查、bootstrap、代码检索、20 孔直接开放与第 21 孔 409、未打孔 403、独立 `math/big.Rat` 复算穿透汇总、0 股清仓留席与免耗孔买回、许愿反馈 429 与回信已读、14 天电报窗口、生产模式 `allowDev=false` 鉴权隔离）。
  - `internal/handler/api_test.go`、`internal/domain/summary/`、`internal/middleware/auth_test.go`、`internal/store/`、`internal/jobs/`。
- **前端（`frontend/scripts/domain.test.mjs`）**：基于原生 `node --test`，覆盖 `fmtExact` / `fmtCompact`、`buildComputedCompanyFromApi`（含 FX 折算）、`computeGroupSummary`、21 家 `formatOwnerOutputLine` 与 `svgToDataUri`。

---

## 四、微信开发者工具验收 SOP

> 涉及前端交互与小程序体验时，统一在微信开发者工具验证 `frontend/dist/weapp`。

### 1. 持仓数据保护铁律
1. 在线写操作测试必须使用隔离身份 `X-Dev-OpenID: e2e-test-runner`，严禁写入 `dev-openid-local`。
2. 测试前后用 `shasum -a 256 backend/data/dev-openid-local.json` 校验哈希完全一致，并删除临时测试文件。

### 2. 核心页面验收清单
- **总部 Tab**：顶层并排双卡（左油墨黑集团汇总卡大号分红、集团实体宣言、默认折叠 6 项 TTM 明细点 `明细 ▾` 展开；右淡橡叶绿二十孔物理硬卡 4×5 点阵无荧光橙催促点，点击翻出完整物理硬卡弹层、安静落孔与空仓买回）正常；实业积木卡直接呈现实物产出与右上角无逗号持股数，好公司不显示绿点、仅分红预警以琥珀色轻点提示；单公司档案抽屉去重（第 3 格展示真实 ROIC/ROE）与增减持/0 股清仓正常；页脚彩色橡果种子（`一颗橡果 · 静待成林`）与版权文字链及未读红点同步消退。
- **0 持仓 1 秒体验卡**：0 持仓时首屏正常呈现 `贵州茅台`/`招商银行`/`长江电力` 切换与 `100/500/1000 股` 无逗号试算，实时更新实物产出与分红，点「为它落第 1 孔」可直通打孔入账。
- **电报 Tab**：近 14 天在持公司法定大事卡片流与安静留白空态正常，断连时显示离线重试条。
- **2 Tab 浮空 Dock、三原色与安全区**：底栏极简 2 Tab 油墨黑浮空 Dock（`总部` · `电报`，纯白激活态 + 棉纸渐变底托）正常；全站仅棉纸白 `#F4F2EC`/`#FFFFFF` + 油墨黑 `#181A18` + 橡叶深绿 `#1E4631`（预警琥珀 `#B45309`），无青柠绿/信号橙与装饰英文 `//`；iPhone 全面屏底部留足 `safe-area-inset-bottom` 不遮挡页脚与抽屉。

---

## 五、新功能「固化成测试」规范

| 改动类型 | 必须同步补充的门禁 |
| --- | --- |
| **新增/删减严选公司** | 触发 `catalog-single-source` 四端校验，同步更新后端总数断言 |
| **新增/修改后端接口或规则** | 在 `e2e_test.go` 补充端到端断言（含边界码 `400/401/403/409/429`） |
| **新增前端计算/文案逻辑** | 在 `frontend/scripts/domain.test.mjs` 补充边界单测 |
| **修复小程序兼容或样式红线** | 在 `scripts/lint-invariants.mjs` 新增静态检查规则永久防回归 |
