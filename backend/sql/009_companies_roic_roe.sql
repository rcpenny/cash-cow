-- =========================================================
-- 009 · 为 companies 补充年度 ROIC / ROE 资本回报率字段
-- 用途：总部页 HOLDINGS ROSTER 展示公司级资本回报质量（非金融显 ROIC，金融显 ROE）。
-- =========================================================

ALTER TABLE companies
  ADD COLUMN ttm_roic DECIMAL(6, 4) NULL COMMENT '最新完整财年投入资本回报率 ROIC（0.3142 = 31.42%）；金融行业为 NULL' AFTER ttm_gross_margin,
  ADD COLUMN ttm_roe  DECIMAL(6, 4) NULL COMMENT '最新完整财年加权净资产收益率 ROE（0.3253 = 32.53%）' AFTER ttm_roic;
