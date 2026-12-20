-- =========================================================
-- 004 · 用户当前实时持仓表（用户层）
-- 业务约束：仅允许对已打孔公司（user_punches）记录持仓；shares = 0 表示清仓空仓保留记录。
-- =========================================================

USE cash_cow;

CREATE TABLE IF NOT EXISTS user_holdings (
  user_id    BIGINT UNSIGNED NOT NULL COMMENT '用户 ID（关联 users.user_id）',
  company_id VARCHAR(32)     NOT NULL COMMENT '公司标识（关联 companies.id）',
  shares     BIGINT UNSIGNED NOT NULL DEFAULT 0 COMMENT '当前持股数（>= 0；0 表示清仓空仓）',
  created_at DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (user_id, company_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户层：实时持仓';

-- =========================================================
-- 示例数据
--
-- | user_id | company_id | shares |
-- | 1       | moutai     | 900    |
-- | 1       | cmb        | 15000  |
-- | 1       | midea      | 3000   |
-- | 1       | cypc       | 10000  |
-- | 1       | yili       | 3000   |
-- =========================================================
