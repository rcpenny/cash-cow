-- 用户层：个人事件签收 / 已阅记录

USE cash_cow;

CREATE TABLE IF NOT EXISTS user_event_acks (
  openid    VARCHAR(64) NOT NULL,
  event_key VARCHAR(64) NOT NULL,
  ack_type  ENUM('dividend','buyback','milestone') NOT NULL,
  acked_at  DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (openid, event_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
