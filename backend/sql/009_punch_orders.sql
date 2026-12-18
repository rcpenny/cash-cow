-- =========================================================
-- 009 · 卡槽买断订单表（用户层 · 微信支付 v3 回调幂等）
-- 商业化规则：每 ¥20 一次性买断 4 个卡槽，wx_tx_id 唯一索引防重复入账。
-- =========================================================

USE cash_cow;

CREATE TABLE IF NOT EXISTS punch_orders (
  out_trade_no VARCHAR(64)    PRIMARY KEY COMMENT '商户订单号（幂等键）',
  openid       VARCHAR(64)    NOT NULL COMMENT '用户 OpenID',
  batches      INT            NOT NULL DEFAULT 1 COMMENT '购买批次数（每批 4 槽）',
  amount_cny   DECIMAL(10, 2) NOT NULL DEFAULT 20.00 COMMENT '实付金额（人民币）',
  status       ENUM('pending','paid','refunded') NOT NULL DEFAULT 'pending' COMMENT '订单状态',
  wx_tx_id     VARCHAR(64)    NULL UNIQUE COMMENT '微信支付交易单号（防回调重复加槽）',
  paid_at      DATETIME       NULL COMMENT '支付成功时间',
  created_at   DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_orders (openid, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户层：20 孔卡槽买断订单';

-- =========================================================
-- 示例数据
--
-- | out_trade_no           | openid           | batches | amount_cny | status | wx_tx_id                      | paid_at             |
-- | CC20261215100001       | dev-openid-local | 1       | 20.00      | paid   | 4200002499202612158812345678  | 2026-12-15 20:15:30 |
-- =========================================================
