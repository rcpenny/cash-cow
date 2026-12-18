-- =========================================================
-- 006 · 持仓变动流水表（用户层 · Append-Only 审计账本）
-- 用途：按股权登记日反查当时真实持股数，严格遵循「不回溯历史，只从录入日向前沉淀」。
-- =========================================================

USE cash_cow;

CREATE TABLE IF NOT EXISTS holding_logs (
  id           BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  openid       VARCHAR(64)     NOT NULL COMMENT '用户 OpenID',
  company_id   VARCHAR(32)     NOT NULL COMMENT '公司标识',
  delta_shares DECIMAL(20, 4)  NOT NULL COMMENT '变动股数（加仓为正，减仓/移出为负）',
  after_shares DECIMAL(20, 4)  NOT NULL COMMENT '变动后总持股数',
  source       ENUM('punch','manual','reinvest','remove','undo') NOT NULL DEFAULT 'manual' COMMENT '变动来源',
  created_at   DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_company_time (openid, company_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户层：持仓变动流水';

-- =========================================================
-- 示例数据
--
-- | id | openid           | company_id | delta_shares | after_shares | source   | created_at          |
-- | 1  | dev-openid-local | moutai     | +900.0000    | 900.0000     | punch    | 2025-01-01 09:30:00 |
-- | 2  | dev-openid-local | moutai     | +100.0000    | 1000.0000    | reinvest | 2026-06-20 14:15:00 |
-- | 3  | dev-openid-local | wuliangye  | -5000.0000   | 0.0000       | remove   | 2026-12-15 21:00:00 |
-- =========================================================
