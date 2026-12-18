-- 用户层：巴菲特 20 孔投资打孔卡不可逆记录（含 10 分钟撤销时间戳与买入理由时间胶囊）

USE cash_cow;

CREATE TABLE IF NOT EXISTS punch_history (
  id           BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  openid       VARCHAR(64)     NOT NULL,
  company_id   VARCHAR(32)     NOT NULL,
  company_code VARCHAR(24)     NOT NULL,
  company_name VARCHAR(64)     NOT NULL,
  punched_date DATE            NOT NULL,
  punched_at   DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '精确打孔时间，用于 10 分钟内手滑撤销校验',
  reason       VARCHAR(255)    NOT NULL DEFAULT '' COMMENT '买入理由时间胶囊',
  is_active    TINYINT(1)      NOT NULL DEFAULT 1 COMMENT '0 表示已移出但孔不可逆',
  created_at   DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_punches (openid, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
