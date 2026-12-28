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
| **2/6** | `cd backend && go test -count=1 ./...` | 全量 Go 单元测试 + 全链路 E2E 契约测试（无缓存） |
| **3/6** | `cd frontend && npm run typecheck` | TypeScript 严格类型检查（`tsc --noEmit`） |
| **4/6** | `cd frontend && npm run test` | 前端领域单测（`frontend/scripts/domain.test.mjs`） |
| **5/6** | `cd frontend && npm run build:weapp` | 微信小程序生产构建 |
| **6/6** | `node scripts/lint-invariants.mjs` | 6 条结构化静态不变量 Linter（精确到 `file:line`） |

---

## 二、6 条结构化静态不变量（`scripts/lint-invariants.mjs`）

1. **`no-inline-svg`**：禁止 `frontend/src/` 与 `dist/weapp/**/*.wxml` 出现内联 `<svg>`（统一走 `svgToDataUri` + `<Image>`）。
2. **`no-bare-child-pseudo`**：禁止 CSS / WXSS 中出现裸 `:first-child` / `:last-child` / `:nth-child` 子伪类选择器（防止微信 `wcsc` 报错）。
3. **`no-comma-formatted-shares`**：禁止前后端对股数使用千分位逗号，全站股数统一纯数字展示（如 `5000股`）。
4. **`catalog-single-source`**：21 家核心公司四端强一致——`backend/internal/model/types.go`、`backend/sql/seeds/dev_seed.sql`、`frontend/src/components/PixelCowIcon.tsx`、`frontend/src/domain/calculator.ts`（`formatOwnerOutputLine`）。
5. **`weapp-bundle-budget`**：`frontend/dist/weapp` 整包严格控制在 **1024 KB 以内**（当前约 **471 KB**，远低于微信 2 MB 主包红线）。
6. **`project-config-appid`**：确保 `frontend/project.config.json` 保持 `"touristappid"`，防止误提交个人/测试 AppID。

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
- **总账 Tab**：顶部 2×2 Bento 积木（深炭黑总账卡展开明细、鼠尾草绿 20 孔微点阵弹层安静落孔与空仓买回、静持天数、仓库入口）正常；名下实业积木（首卡全宽 + 2 列积木 + 虚线添加卡，股数无逗号）与单公司档案抽屉增减持/0 股清仓正常；页脚版权文字链（`初心与思路 · 许愿与反馈 · 口径与底线`）与未读红点同步消退。
- **仓库 Tab**：《实业入库清点单》正常呈现所有在持公司的年度实物产出与估算累计产出，点击直达公司档案抽屉。
- **电报 Tab**：近 14 天法定大事 Bento 卡片流与安静留白空态正常，断连时显示离线重试条。
- **安全区**：iPhone 全面屏底部浮空 Dock 留出安全区不遮挡内容。

---

## 五、新功能「固化成测试」规范

| 改动类型 | 必须同步补充的门禁 |
| --- | --- |
| **新增/删减严选公司** | 触发 `catalog-single-source` 四端校验，同步更新后端总数断言 |
| **新增/修改后端接口或规则** | 在 `e2e_test.go` 补充端到端断言（含边界码 `400/401/403/409/429`） |
| **新增前端计算/文案逻辑** | 在 `frontend/scripts/domain.test.mjs` 补充边界单测 |
| **修复小程序兼容或样式红线** | 在 `scripts/lint-invariants.mjs` 新增静态检查规则永久防回归 |
