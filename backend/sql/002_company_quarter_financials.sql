-- =========================================================
-- 002 · 公司单季财报事实表（公共事实层 · TTM 滚动计算源）
-- 用途：每发布一份季报只需插入 1 行单季数据，由后台汇总最近 4 个季度
--      自动刷新 companies 表的 ttm_* 缓存字段，口径透明可追溯。
-- =========================================================

USE cash_cow;

CREATE TABLE IF NOT EXISTS company_quarter_financials (
  company_id             VARCHAR(32)    NOT NULL COMMENT '公司标识',
  fiscal_year            SMALLINT       NOT NULL COMMENT '财年，如 2026',
  quarter                TINYINT        NOT NULL COMMENT '季度：1 / 2 / 3 / 4（单季非累计）',
  revenue_cny            DECIMAL(20, 2) NOT NULL COMMENT '单季营业收入（人民币）',
  gross_profit_cny       DECIMAL(20, 2) NOT NULL COMMENT '单季毛利（人民币）',
  net_profit_cny         DECIMAL(20, 2) NOT NULL COMMENT '单季归母净利润（人民币）',
  operating_cashflow_cny DECIMAL(20, 2) NOT NULL COMMENT '单季经营活动现金流净额（OCF）',
  capex_cny              DECIMAL(20, 2) NOT NULL DEFAULT 0.00 COMMENT '单季购建固定/无形资产资本开支（正数）',
  free_cash_flow_cny     DECIMAL(20, 2) NOT NULL COMMENT '单季自由现金流 = OCF - CapEx',
  report_date            DATE           NULL COMMENT '财报公告日',
  source_url             VARCHAR(255)   NOT NULL DEFAULT '' COMMENT '交易所公告出处链接',
  created_at             DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (company_id, fiscal_year, quarter),
  INDEX idx_company_recent (company_id, fiscal_year DESC, quarter DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='公共事实层：单季财报明细（用于滚动计算 TTM）';

-- =========================================================
-- 示例数据（贵州茅台最近 4 季度汇总即得 TTM）
--
-- | company_id | fiscal_year | quarter | revenue_cny     | gross_profit_cny | net_profit_cny  | operating_cashflow_cny | capex_cny      | free_cash_flow_cny |
-- | moutai     | 2025        | 4       | 48200000000.00  | 44300000000.00   | 23100000000.00  | 25600000000.00         | 1800000000.00  | 23800000000.00     |
-- | moutai     | 2026        | 1       | 46485000000.00  | 42720000000.00   | 24065000000.00  | 21400000000.00         | 1200000000.00  | 20200000000.00     |
-- | moutai     | 2026        | 2       | 36966000000.00  | 33970000000.00   | 17630000000.00  | 18200000000.00         | 1500000000.00  | 16700000000.00     |
-- | moutai     | 2026        | 3       | 40403000000.00  | 37130000000.00   | 17525000000.00  | 19300000000.00         | 1500000000.00  | 17800000000.00     |
-- =========================================================
