# OAKTREE CLUB · 测试与质量门禁

> 原则：**每踩一次坑，直接固化进 Linter 或自动化测试。** PR 合并前必跑 `bash scripts/verify.sh`。

## 6 阶段一键门禁（`scripts/verify.sh`）
1. `cd backend && go vet ./...`
2. `cd backend && go test -race -count=1 ./...`（含 `e2e_test.go` 全生命周期契约测试与并发竞争检测）
3. `cd frontend && npm run typecheck`（`tsc --noEmit`）
4. `cd frontend && npm run test`（`frontend/scripts/domain.test.mjs`）
5. `cd frontend && npm run build:weapp`
6. `node scripts/lint-invariants.mjs`（9 条结构化静态不变量）

## 9 条静态不变量（`scripts/lint-invariants.mjs`）
1. `no-inline-svg`：源码与编译 WXML 零内联 `<svg>`。
2. `no-bare-child-pseudo`：CSS/WXSS 零裸子伪类。
3. `no-comma-formatted-shares`：全站股数无千分位逗号。
4. `catalog-single-source`：21 家公司在 `types.go` / `dev_seed.sql` / `PixelCowIcon.tsx` / `formatOwnerOutputLine` 四端强一致。
5. `weapp-bundle-budget`：`dist/weapp` ≤ 1024 KB（当前 ~472 KB）。
6. `project-config-appid`：`project.config.json` 保持 `"touristappid"`。
7. `weapp-safe-area-bottom`：底栏/抽屉样式必含 `env(safe-area-inset-bottom)`。
8. `no-bare-fr-grid-tracks`：多列 Grid 禁止裸 `fr`，须用 `minmax(0, ...)`。
9. `no-dead-user-api-routes`：`api.go` 全部用户端路由须在 `frontend/src/` 有实际调用。

## 微信开发者工具验收 SOP
- **数据保护**：写测试仅用 `X-Dev-OpenID: e2e-test-runner`，严禁改动 `backend/data/dev-openid-local.json`（测试前后校验 SHA256）。
- **核心检查**：顶层并排双卡（汇总折叠明细 + 二十孔硬卡）、实业卡实物产出与无逗号股数（仅预警琥珀点）、0 持仓 1 秒体验卡、底部 2 Tab 油墨黑浮空 Dock（`总部 · 电报` + 渐变安全区底托）、弹窗 `<ScrollView>` 左右对齐与滚动、三原色无荧光色与 `//`。
- **固化规范**：改公司触 `catalog-single-source`；改接口补 `e2e_test.go`；改计算补 `domain.test.mjs`；修样式/兼容坑补 `lint-invariants.mjs`。
