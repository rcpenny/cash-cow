-- 公共事实层：严选公司名录（全 DECIMAL 精度，禁止 FLOAT/DOUBLE）

USE cash_cow;

CREATE TABLE IF NOT EXISTS companies (
  id                 VARCHAR(32)    PRIMARY KEY,
  code               VARCHAR(24)    NOT NULL UNIQUE,
  name               VARCHAR(64)    NOT NULL,
  alias              VARCHAR(64)    NOT NULL,
  sector             VARCHAR(64)    NOT NULL,
  total_shares       DECIMAL(20, 0) NOT NULL,
  revenue_cny        DECIMAL(20, 2) NOT NULL,
  gross_margin       DECIMAL(6, 4)  NOT NULL DEFAULT 0.0000 COMMENT '毛利率（如 0.9190 表示 91.9%）',
  net_profit_cny     DECIMAL(20, 2) NOT NULL,
  free_cash_flow_cny DECIMAL(20, 2) NOT NULL DEFAULT 0.00 COMMENT '年度自由现金流（人民币）',
  dividend_cny       DECIMAL(20, 2) NOT NULL,
  employees          INT            NOT NULL DEFAULT 0,
  physical_json      JSON           NOT NULL COMMENT '差异化实物产出公式与单位',
  admission_note     VARCHAR(255)   NOT NULL DEFAULT '',
  updated_at         DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
