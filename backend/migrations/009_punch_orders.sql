-- 用户层：卡槽买断订单（微信支付回调幂等）

USE cash_cow;

CREATE TABLE IF NOT EXISTS punch_orders (
  out_trade_no VARCHAR(64)    PRIMARY KEY,
  openid       VARCHAR(64)    NOT NULL,
  batches      INT            NOT NULL DEFAULT 1,
  amount_cny   DECIMAL(10, 2) NOT NULL DEFAULT 20.00,
  status       ENUM('pending','paid','refunded') NOT NULL DEFAULT 'pending',
  wx_tx_id     VARCHAR(64)    NULL UNIQUE,
  paid_at      DATETIME       NULL,
  created_at   DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_orders (openid, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
