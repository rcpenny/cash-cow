-- =========================================================
-- 001 · 严选公司名录与 TTM 财务缓存表（公共事实层）
-- 用途：存放严选现金牛公司基础档案、大类行业、最新 TTM（最近 4 季度）
--      滚动财务汇总及差异化实物产出公式，供前端高频直读。
-- =========================================================

USE cash_cow;

CREATE TABLE IF NOT EXISTS companies (
  id                     VARCHAR(32)    PRIMARY KEY COMMENT '内部标识，如 moutai / cmb',
  code                   VARCHAR(24)    NOT NULL UNIQUE COMMENT '交易所标准代码，如 600519.SH / 00700.HK',
  name                   VARCHAR(64)    NOT NULL COMMENT '公司全称，如 贵州茅台',
  alias                  VARCHAR(64)    NOT NULL COMMENT '企业主视角昵称，如 茅台镇名酒厂',
  macro_sector           VARCHAR(16)    NOT NULL COMMENT '大类行业：消费 / 金融 / 能源 / 工业 / 科技',
  sector                 VARCHAR(64)    NOT NULL COMMENT '细分行业，如 高端白酒 / 水力发电',
  total_shares           DECIMAL(20, 0) NOT NULL COMMENT '最新总股本（股）',
  ttm_revenue_cny        DECIMAL(20, 2) NOT NULL COMMENT 'TTM（最近4季度）营业收入（人民币）',
  ttm_gross_margin       DECIMAL(6, 4)  NOT NULL COMMENT 'TTM 综合毛利率（如 0.9190 表示 91.9%）',
  ttm_net_profit_cny     DECIMAL(20, 2) NOT NULL COMMENT 'TTM（最近4季度）归母净利润（人民币）',
  ttm_free_cash_flow_cny DECIMAL(20, 2) NOT NULL COMMENT 'TTM 自由现金流 = OCF - CapEx（人民币）',
  annual_dividend_cny    DECIMAL(20, 2) NOT NULL COMMENT '最近年度现金分红总额（人民币）',
  ttm_updated_quarter    VARCHAR(16)    NOT NULL DEFAULT '2026Q3' COMMENT '当前 TTM 截止财报季度',
  employees              INT            NOT NULL DEFAULT 0 COMMENT '在职员工总数',
  physical_json          JSON           NOT NULL COMMENT '实物产出换算参数（unitName / totalOutput / type）',
  admission_note         VARCHAR(255)   NOT NULL DEFAULT '' COMMENT '严选准入说明',
  is_listed_in_catalog   TINYINT(1)     NOT NULL DEFAULT 1 COMMENT '是否在名录中开放收录',
  updated_at             DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_macro_sector (macro_sector)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='公共事实层：严选公司名录与 TTM 财务缓存';

-- =========================================================
-- 示例数据（供评审参考，完整可执行脚本见 backend/sql/seeds/dev_seed.sql）
--
-- | id      | code      | name     | macro_sector | total_shares   | ttm_revenue_cny  | ttm_gross_margin | ttm_net_profit_cny | ttm_free_cash_flow_cny | annual_dividend_cny |
-- | moutai  | 600519.SH | 贵州茅台 | 消费         | 1252270215     | 172054000000.00  | 0.9190           | 82320000000.00     | 78500000000.00         | 65033000000.00      |
-- | cmb     | 600036.SH | 招商银行 | 金融         | 25219845601    | 337532000000.00  | 0.6250           | 150181000000.00    | 118000000000.00        | 50843000000.00      |
-- | midea   | 000333.SZ | 美的集团 | 工业         | 7597145346     | 458502000000.00  | 0.2640           | 43945000000.00     | 48200000000.00         | 32668000000.00      |
-- | cypc    | 600900.SH | 长江电力 | 能源         | 24468217716    | 86500000000.00   | 0.5850           | 34200000000.00     | 42500000000.00         | 24000000000.00      |
-- =========================================================
