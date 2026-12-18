-- 用户层：持仓变动流水（用于按股权登记日反查真实持股，不回溯历史）

USE cash_cow;

CREATE TABLE IF NOT EXISTS holding_logs (
  id           BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  openid       VARCHAR(64)     NOT NULL,
  company_id   VARCHAR(32)     NOT NULL,
  delta_shares DECIMAL(20, 4)  NOT NULL,
  after_shares DECIMAL(20, 4)  NOT NULL,
  source       ENUM('manual','reinvest','remove') NOT NULL DEFAULT 'manual',
  created_at   DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_company_time (openid, company_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
