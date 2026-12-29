# OAKTREE CLUB · 视觉与交互规范

> **橡木棉纸三原色体系**：统一中文排印与 `tabular-nums`，克制留白。

## 色彩与材质（`styles/bento-oak.css`）

| 角色 | Token | 色值 | 用途 |
| --- | --- | --- | --- |
| 棉纸白 | `--bg` | `#F4F2EC` | 全局底色、底栏安全区底托 |
| 陶瓷白 | `--card` | `#FFFFFF` | 实业卡、电报卡、弹层、Dock 激活态 |
| 油墨黑 | `--dark` / `--ink` | `#181A18` | 集团汇总卡、底部浮空 Dock、主文字 |
| 橡叶深绿 / 淡底 | `--oak` / `--oak-soft` | `#1E4631` / `#E6EFE9` | 二十孔硬卡、分红与个人影响强调 |
| 预警琥珀 | `--amber` | `#B45309` | 仅用于真实分红预警（`watch`） |
| 次级灰 | `--muted` | `#787B77` | 股数、日期与辅助说明 |

- **图腾**：顶栏与电报空态用黑白木刻橡树；页脚用彩色橡果（`一颗橡果 · 静待成林`）；公司原创木刻徽标（`PixelCowIcon.tsx`）走 `svgToDataUri` + `<Image>`。
- **字体**：`Inter / PingFang SC`（数字 `tabular-nums`）+ `SF Mono`（代码/孔位/日期）。

## 页面结构
- **底部浮空 Dock**：油墨黑胶囊底栏 + 纯白激活态 + 棉纸渐变安全区底托（`env(safe-area-inset-bottom)`）。
- **`总部`（`HomeView`）**：顶层并排双卡（集团汇总 + 二十孔点阵）+ 2 列实物产出网格；0 持仓展示 1 秒体验卡。
- **`电报`（`TimelineView`）**：近 14 天法定大事卡片流，无事居中橡树留白。
- **抽屉（`FactorySheet` / `PunchCardBanner`）**：`<ScrollView>` 零左右 padding，内层 `.sheet-content` 承载留白与底部安全区。

## 硬红线
- 股数纯数字无逗号；Toast 末尾无句号；零内联 `<svg>`；零 CSS 裸子伪类；多列 Grid 一律 `minmax(0, ...)`。
