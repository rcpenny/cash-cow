# OAKTREE CLUB · 测试、验收与质量门禁规范

> 本项目测试与自动化验收的唯一出处。借鉴 Lauren Tan (`@poteto`) 的 `pstack` 工程理念：**AI 时代的瓶颈不在写代码速度，而在验证与防回归**——每踩过一次坑，不靠口头记忆，直接固化进 Linter 或非同义反复（non-tautological）的自动化测试里。

---

## 一、一键全栈门禁（PR 合并前必跑）

任何代码、样式、名录或文案改动，提交 PR 前统一执行：

```bash
bash scripts/verify.sh
```

门禁按顺序执行 **6 个阶段**，任一阶段失败立即中止并返回非零退出码：

| 阶段 | 命令 | 验证内容 |
| :---: | --- | --- |
| **1/6** | `cd backend && go vet ./...` | Go 静态分析、格式串与常见逻辑缺陷检查 |
| **2/6** | `cd backend && go test -count=1 ./...` | 全量 Go 单元测试 + 全链路 E2E 契约测试（无缓存） |
| **3/6** | `cd frontend && npm run typecheck` | TypeScript 严格类型检查（`tsc --noEmit`） |
| **4/6** | `cd frontend && npm run test` | 前端领域逻辑单测（`frontend/scripts/domain.test.mjs`） |
| **5/6** | `cd frontend && npm run build:weapp` | 微信小程序生产构建（验证 Vite/Taro 编译与产物完整） |
| **6/6** | `node scripts/lint-invariants.mjs` | 7 条项目结构化不变量静态 Linter（精确到 `file:line`） |

前端也可单独执行快捷命令：

```bash
cd frontend
npm run test    # 运行前端领域单测
npm run lint    # 运行结构化不变量 Linter
npm run verify  # 调用全栈 bash ../scripts/verify.sh
```

---

## 二、7 条结构化静态不变量（`scripts/lint-invariants.mjs`）

这些规则全部来自项目真实踩过的坑，已固化为自动门禁：

1. **`no-inline-svg`**：禁止 `frontend/src/` JSX 与编译产物 `dist/weapp/**/*.wxml` 出现内联 `<svg>`（微信小程序 WXML 不支持内联 SVG，必须统一走 `svgToDataUri` + `<Image>`）。
2. **`no-bare-child-pseudo`**：禁止 CSS / WXSS 中出现裸 `> :last-child` 等伪类子选择器（微信 `wcsc` 编译报错）。
3. **`no-comma-formatted-shares`**：禁止前后端对股数使用千分位逗号（如 `shares.toLocaleString()` 或 `formatUintWithCommas(shares)`），全站股数统一纯数字展示（如 `5000股`）。
4. **`catalog-single-source`**：名录四端强一致校验——`backend/internal/model/types.go` 中的每家核心公司 ID 必须同时存在于：
   - `backend/sql/seeds/dev_seed.sql`（数据库种子）
   - `frontend/src/components/PixelCowIcon.tsx`（专属 64×64 实景木刻图标）
   - `frontend/src/domain/calculator.ts` 的 `formatOwnerOutputLine`（差异化企业主经营句式）
5. **`owner-quotes-integrity`**：`frontend/src/domain/quotes.ts` 中全部 50 条巴菲特/芒格语录必须具备非空且唯一的 `author`、`source`、`text`。
6. **`weapp-bundle-budget`**：`frontend/dist/weapp` 整包体积严格控制在 **1024 KB 以内**（当前约 **564.5 KB**，远低于微信 2 MB 主包红线），防止死 CSS 或大体积图片混入。
7. **`project-config-appid`**：检查 `frontend/project.config.json` 保持默认 `"touristappid"`，防止把个人/测试 AppID 误提交进仓库。

---

## 三、自动化测试矩阵

### 1. 后端测试（`backend/`）

| 文件 | 覆盖范围 |
| --- | --- |
| `internal/handler/e2e_test.go` | **全生命周期非同义反复 E2E 契约测试**（`httptest.NewServer` + 独立 `t.TempDir()`，零污染本地数据）：<br>• 健康检查、bootstrap、按代码 `600519`/`519` 检索<br>• 打孔、未打孔 403、调股数与 10M 上限校验<br>• 独立 `math/big.Rat` 复算穿透营收/净利/分红/加权毛利率<br>• 拖拽排序持久化、0 股清仓保留孔位、买回免耗新孔<br>• 扩容包 +4 孔与 20 孔硬封顶（402 / 409）<br>• 许愿反馈、每日 429 限流、管理端回复（403/200）、未读数与标已读<br>• 经营电报 14 天窗口、`?days=30` 强封顶 14、`?days=0` 返回 400、纯数字股数<br>• 生产模式（`allowDev=false`）严格拒收 `X-Dev-OpenID`（401），放行 `X-WX-OPENID` 与 `X-Admin-Token` |
| `internal/handler/api_test.go` | 各接口单点边界与参数校验 |
| `internal/domain/summary/` | `big.Rat` 多币种穿透与精度汇总单测 |
| `internal/middleware/auth_test.go` | 生产/开发鉴权隔离单测 |
| `internal/store/` | `LocalJSONStore` / `MySQLStore` 迁移与读写测试 |
| `internal/jobs/` | 每日汇率 / TTM 财报 / 经营电报定时任务单测 |

### 2. 前端领域单测（`frontend/scripts/domain.test.mjs`）

基于 Node 原生 `node --test` 直接编译运行真实 TS 源码，零额外测试框架负担，覆盖：
- `fmtExact` / `fmtCompact` 金额与边界格式化；
- `buildComputedCompanyFromApi`（含非 CNY 币种 FX 折算验证）；
- `computeGroupSummary` 集团加权毛利率/净利率/分红率；
- `formatOwnerOutputLine` 覆盖全部 21 家核心公司；
- `OWNER_QUOTES` 50 条完整性与 `svgToDataUri` UTF-8 Base64 编码正确性。

---

## 四、本地接口联调 & 微信开发者工具验收 SOP

> **原则**：涉及前端交互与小程序真机/模拟器体验时，**统一在微信开发者工具验证 `frontend/dist/weapp`**，不以桌面浏览器替代小程序验收。

### 1. 持仓数据保护铁律（执行在线接口测试前必做）
1. 任何对 `http://127.0.0.1:8080` 发起写操作的 E2E 测试，**必须使用隔离测试身份** `X-Dev-OpenID: e2e-test-runner`，严禁直接写入用户的 `dev-openid-local`。
2. 测试前记录 `backend/data/dev-openid-local.json` 的 SHA256：
   ```bash
   shasum -a 256 backend/data/dev-openid-local.json
   ```
3. 测试结束后删除测试产生的临时文件（如 `backend/data/e2e-test-runner.json`），再次比对 `dev-openid-local.json` 的 SHA256 与持仓明细完全一致。

### 2. 微信开发者工具验收清单
- **基础连通**：右上角「详情 → 本地设置」勾选「不校验合法域名」，本地启动 `cd backend && go run ./cmd/server`。
- **藏品 Tab**：
  - 20 孔打孔卡展开/收起正常，点击 `XX·空` 席位可直达买回控制台；
  - 卡匣视图：奇数家公司末尾补齐 `+ 打孔收录` 格，偶数家新起整行；长按卡匣可进入触屏 `REORDER` 排序模式；
  - 铭牌视图：差异化企业主经营句式清晰，股数无千分位逗号；
  - 公司详情抽屉：经营账本指标（归属营业收入/净利润/现金分红）与石板灰/深蓝/实业绿进度条清晰，调整股数与 0 股清仓正常。
- **电报 Tab**：仅展示持仓公司最近 14 天内已发布动态，列表顺畅滚动，断连时显示重试按钮。
- **总部 Tab**：
  - CRT 总账指标、旗下实业构成、在持明细与带真实出处的巴芒语录正常；
  - 「生成集团成绩单晒单卡」弹窗脱敏（零股数/零金额），一键复制电报成功；
  - 底部 3.5" 软盘架左右居中箭头 `‹` / `›` 滑动正常，`DISK 02` 未读回信与底栏「总部」红点同步消退。
- **异常与安全区**：停止后端测试 `! OFFLINE · [ 重试 ]` 状态条与恢复；iPhone 全面屏底部留出安全区不遮挡底栏。

---

## 五、后续新功能「固化成测试」规范

每次新增功能或修复 Bug 时，按以下决策表同步补齐门禁，防止同类问题复发：

| 改动类型 | 必须同步补充的固化门禁 |
| --- | --- |
| **新增/删减严选公司** | 自动触发 `lint-invariants.mjs` 的 `catalog-single-source`（4 端缺一即报错），同步更新 `api_test.go` / `e2e_test.go` 公司总数断言 |
| **新增/修改后端接口或业务规则** | 在 `backend/internal/handler/e2e_test.go` 补充端到端生命周期断言（含边界错误码 400/401/402/403/409/429） |
| **新增前端计算/格式化/文案逻辑** | 在 `frontend/scripts/domain.test.mjs` 补充边界单测 |
| **修复小程序兼容或样式红线 Bug** | 在 `scripts/lint-invariants.mjs` 新增 1 条正则/AST 静态检查规则，永久封堵该类回归 |
| **上线微信云托管前** | 额外验证 `APP_ENV=prod` 鉴权隔离（已由 `TestE2EProdAuthRejectsDevOpenID` 固化）与真机 `callContainer` 联调 |
