# OAKTREE CLUB · 橡树俱乐部

> **买股票，就是买公司。** 一个好公司收藏俱乐部：提供与好生意相处的真实体验（实物产出、归属财报、法定电报、1 秒拥有感），并融入巴菲特与芒格的小巧思（终身二十孔硬卡、长期静持等），带来安静笃定的情绪价值。

- **定位**：90% 极简实业工具（普通人顺手）+ 10% 巴芒小巧思（信徒上头）；商业化与付费逻辑后面再说。
- **不为**：不盯盘、不荐股、不卖焦虑、不做盲盒/养成噪音、不靠促交易或多打孔收费。
- **现状**：严选 21 家核心 A 股（2026Q3 TTM，跨市场延后）；Go + MySQL/LocalJSON 后端 + Taro 4 微信小程序（`dist/weapp` ~472 KB，6/6 质量门禁全绿）。

## 快速启动

```bash
cd backend && go run ./cmd/server              # 后端 :8080（配 MYSQL_DSN 自动切 MySQL）
cd frontend && npm install && npm run build:weapp  # 小程序构建（H5 用 build:h5）
bash scripts/verify.sh                         # 6 阶段全栈质量门禁
```

## 文档索引

| 文档 | 说明 |
| --- | --- |
| [product-design.md](./docs/product-design.md) | 核心定位、已完成功能与演进脑暴池 |
| [ux-design.md](./docs/ux-design.md) | 诚实三原色视觉与 2 Tab 交互规范 |
| [twenty-hole-punch-card.md](./docs/twenty-hole-punch-card.md) | 终身 20 孔物理硬卡规则 |
| [tech-design.md](./docs/tech-design.md) | 技术栈、目录、接口与数据表 |
| [test.md](./docs/test.md) | 6 阶段门禁、9 条静态不变量与验收 SOP |
| [whats-next.md](./docs/whats-next.md) | 上线冲刺与后续路线图 |
| [core-21-shareholder-return.md](./docs/core-21-shareholder-return.md) | 21 家核心资产 2021–2025 每股分红+回购底表 |
| [legal.md](./docs/legal.md) | 合规与隐私底线 |
| [mastermind.md](./docs/mastermind.md) | 四位大师评审共识精粹 |
| [dev-log.md](./docs/dev-log.md) | 里程碑开发日志 |
