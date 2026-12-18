-- 用户层：用户基础与 20 孔打孔卡额度

USE cash_cow;

CREATE TABLE IF NOT EXISTS users (
  openid            VARCHAR(64)    PRIMARY KEY,
  unionid           VARCHAR(64)    NULL,
  purchased_batches INT            NOT NULL DEFAULT 0 COMMENT '已购买的 ¥20/4槽 批次',
  vault_spent_cny   DECIMAL(16, 2) NOT NULL DEFAULT 0.00,
  created_at        DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
