-- =========================================================
-- 005 · 用户反馈与公司许愿记录表（用户层）
-- 业务约束：承接总部「许愿与反馈」入口；Append-Only 记录，每人每个自然日最多 1 条。
-- =========================================================

USE cash_cow;

CREATE TABLE IF NOT EXISTS user_feedbacks (
  id            BIGINT UNSIGNED AUTO_INCREMENT COMMENT '反馈主键 ID',
  user_id       BIGINT UNSIGNED NOT NULL       COMMENT '用户 ID（关联 users.user_id）',
  feedback_date DATE            NOT NULL       COMMENT '提交自然日（YYYY-MM-DD，用于限流每人每日 1 条）',
  category      VARCHAR(16)     NOT NULL       COMMENT '类型：wishlist(公司许愿) / suggestion(功能建议) / bug(问题反馈)',
  content       VARCHAR(500)    NOT NULL       COMMENT '反馈正文（去首尾空白后 1~500 字）',
  status        VARCHAR(16)     NOT NULL DEFAULT 'pending' COMMENT '处理状态：pending / accepted / resolved / closed',
  created_at    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uk_user_date (user_id, feedback_date),
  KEY idx_status_created (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户层：反馈与公司许愿记录';
