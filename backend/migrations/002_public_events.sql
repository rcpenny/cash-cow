-- 公共事实层：公共经营事件库（分红 / 回购 / 经营大事件，核心锚点：股权登记日）

USE cash_cow;

CREATE TABLE IF NOT EXISTS public_events (
  id           VARCHAR(64)  PRIMARY KEY,
  company_id   VARCHAR(32)  NOT NULL,
  event_type   ENUM('dividend','buyback','milestone') NOT NULL,
  record_date  DATE         NOT NULL COMMENT '股权登记日 / 事件发生日',
  title        VARCHAR(128) NOT NULL,
  payload_json JSON         NOT NULL COMMENT '分红比例/每股派息/回购注销比例等',
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_company_date (company_id, record_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
