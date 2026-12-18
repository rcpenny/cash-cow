-- 用户层：当前实时持仓与展柜排序

USE cash_cow;

CREATE TABLE IF NOT EXISTS user_holdings (
  openid     VARCHAR(64)    NOT NULL,
  company_id VARCHAR(32)    NOT NULL,
  shares     DECIMAL(20, 4) NOT NULL,
  sort_order INT            NOT NULL DEFAULT 0,
  created_at DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (openid, company_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
