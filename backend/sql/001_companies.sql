-- =========================================================
-- 001 · 严选公司名录与 TTM 财务缓存表（公共事实层）
-- 用途：存放严选现金牛公司基础档案、行业编码、最新 TTM（最近 4 季度）
--      滚动财务汇总及实物产出换算参数，供前端高频直读。
--
-- 设计约定：
--   1. TTM 列由刷新任务按季度整体重算并同步写入 ttm_updated_quarter。
--   2. 金额按公司原币存储（A 股 CNY，港股 HKD），币种见 report_currency /
--      dividend_currency；集团汇总时通过 002_fx_rates 折算为 CNY。
--   3. 分类字段存整数编码，映射由后端 Go 常量维护；编码一经分配不得修改或复用。
--        sector        → Go Sector：1 能源 / 2 消费 / 3 金融 / 4 工业 / 5 科技 / 6 医药 / 7 公用 / 8 交运 / 9 材料
--        sub_sector    → Go SubSector
-- =========================================================

USE cash_cow;

CREATE TABLE IF NOT EXISTS companies (
  id                      VARCHAR(32)       NOT NULL COMMENT '内部标识，如 moutai / cmb',
  code                    VARCHAR(24)       NOT NULL COMMENT '交易所标准代码，如 600519.SH / 00700.HK',
  name                    VARCHAR(64)       NOT NULL COMMENT '公司全称，如 贵州茅台',
  alias                   VARCHAR(64)       NOT NULL COMMENT '企业主视角昵称，如 茅台镇名酒厂',
  sector                  TINYINT UNSIGNED  NOT NULL COMMENT '大类行业编码：1 能源 / 2 消费 / 3 金融 / 4 工业 / 5 科技 / 6 医药 / 7 公用 / 8 交运 / 9 材料（Go Sector）',
  sub_sector              SMALLINT UNSIGNED NOT NULL COMMENT '细分行业编码（Go SubSector）',
  total_shares            BIGINT UNSIGNED   NOT NULL COMMENT '最新总股本（股）',

  -- ---------- TTM 财务缓存（原币） ----------
  report_currency         CHAR(3)           NOT NULL DEFAULT 'CNY' COMMENT '财务数据币种：CNY / HKD',
  ttm_revenue             DECIMAL(20, 2)    NOT NULL COMMENT 'TTM 营业收入（原币）',
  ttm_gross_margin        DECIMAL(6, 4)     NULL     COMMENT 'TTM 综合毛利率（0.9190 = 91.9%）；金融行业不适用为 NULL',
  ttm_net_profit          DECIMAL(20, 2)    NOT NULL COMMENT 'TTM 归母净利润（原币）',
  ttm_free_cash_flow      DECIMAL(20, 2)    NULL     COMMENT 'TTM 自由现金流 = OCF - CapEx（原币）；金融行业不适用为 NULL',
  ttm_owner_earnings      DECIMAL(20, 2)
    AS (CASE WHEN sector = 3 /* 金融 */ THEN ttm_net_profit
             ELSE ttm_free_cash_flow END) STORED
                                                       COMMENT '所有者盈余（生成列）：金融取净利润，其余取自由现金流；汇总统一用此列',
  dividend_currency       CHAR(3)           NOT NULL DEFAULT 'CNY' COMMENT '分红币种：CNY / HKD',
  ttm_dividend            DECIMAL(20, 2)    NOT NULL COMMENT 'TTM 现金分红总额：最近 12 个月按派息日统计（分红币种）',
  ttm_updated_quarter     CHAR(6)           NOT NULL COMMENT 'TTM 截止财报季度，如 2026Q3（= 2025Q4~2026Q3）',

  -- ---------- 档案与展示 ----------
  employee_cnt            INT UNSIGNED      NULL     COMMENT '在职员工总数；未知为 NULL',
  physical_json           JSON              NOT NULL COMMENT '实物产出换算参数：{unitName, shortUnit, totalOutput, depositsTotal?}',
  admission_note          VARCHAR(255)      NOT NULL DEFAULT '' COMMENT '开发者准入说明：解释该企业为何满足 Cash Cow 标准',
  is_cash_cow             TINYINT(1)        NOT NULL DEFAULT 1 COMMENT '是否为现金牛（0 = 已除名）',

  created_at              DATETIME          NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at              DATETIME          NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uk_code (code),
  INDEX idx_cash_cow_sector (is_cash_cow, sector),

  CONSTRAINT chk_gross_margin   CHECK (ttm_gross_margin IS NULL OR ttm_gross_margin BETWEEN -1 AND 1),
  CONSTRAINT chk_fcf_required   CHECK (sector = 3 OR ttm_free_cash_flow IS NOT NULL),
  CONSTRAINT chk_report_ccy     CHECK (report_currency IN ('CNY', 'HKD')),
  CONSTRAINT chk_dividend_ccy   CHECK (dividend_currency IN ('CNY', 'HKD')),
  CONSTRAINT chk_ttm_quarter    CHECK (ttm_updated_quarter REGEXP '^[0-9]{4}Q[1-4]$')
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='公共事实层：严选公司名录与 TTM 财务缓存';

-- =========================================================
-- 示例数据（完整可执行脚本见 backend/sql/seeds/dev_seed.sql）
--
-- | id      | code      | sector | report_ccy | ttm_net_profit   | ttm_free_cash_flow | ttm_owner_earnings | ttm_dividend    |
-- | moutai  | 600519.SH | 2 消费       | CNY        | 82320000000.00   | 78500000000.00     | 78500000000.00     | 65033000000.00  |
-- | cmb     | 600036.SH | 3 金融       | CNY        | 150181000000.00  | NULL               | 150181000000.00    | 50843000000.00  |
-- | tencent | 00700.HK  | 5 科技       | HKD        | 210870000000.00  | 179350000000.00    | 179350000000.00    | 41300000000.00  |
-- =========================================================
