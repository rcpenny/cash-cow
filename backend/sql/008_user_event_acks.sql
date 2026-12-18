-- =========================================================
-- 008 · 个人事件签收 / 已阅记录表（用户层）
-- 用途：记录分红红章签收、回购增厚收下与经营大事件已阅状态。
-- =========================================================

USE cash_cow;

CREATE TABLE IF NOT EXISTS user_event_acks (
  openid    VARCHAR(64) NOT NULL COMMENT '用户 OpenID',
  event_key VARCHAR(64) NOT NULL COMMENT '关联 public_events.id（或前端事件键）',
  ack_type  ENUM('dividend','buyback','milestone') NOT NULL COMMENT '签收类型',
  acked_at  DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '盖章/已阅时间',
  PRIMARY KEY (openid, event_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户层：事件签收与已阅记录';

-- =========================================================
-- 示例数据
--
-- | openid           | event_key             | ack_type  | acked_at            |
-- | dev-openid-local | moutai-div-2026-final | dividend  | 2026-06-19 10:12:00 |
-- | dev-openid-local | midea-bb-2026         | buyback   | 2026-11-13 09:05:00 |
-- =========================================================
