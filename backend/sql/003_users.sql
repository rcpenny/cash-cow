-- =========================================================
-- 003 · 用户基础档案表（用户层）
-- 鉴权：小程序侧通过微信云托管透传 X-WX-OPENID 查 user_id；
--      所有用户子表统一关联 user_id，便于未来扩展多端账号。
-- =========================================================

USE cash_cow;

CREATE TABLE IF NOT EXISTS users (
  user_id          BIGINT UNSIGNED AUTO_INCREMENT COMMENT '内部用户主键 ID',
  openid           VARCHAR(64)     NULL           COMMENT '微信小程序 OpenID（多端扩展时可为 NULL）',
  unionid          VARCHAR(64)     NULL           COMMENT '微信开放平台 UnionID（可选）',
  punch_capacity   TINYINT UNSIGNED NOT NULL DEFAULT 20 COMMENT '一生 20 孔打孔上限（全部开放，封顶 20）',
  created_at       DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (user_id),
  UNIQUE KEY uk_openid (openid),
  UNIQUE KEY uk_unionid (unionid)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户层：基础档案';

-- =========================================================
-- 示例数据
--
-- | user_id | openid            | unionid |
-- | 1       | dev-openid-local  | NULL    |
-- =========================================================
