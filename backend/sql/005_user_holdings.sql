-- =========================================================
-- 005 · 用户当前实时持仓与展柜排序表（用户层）
-- 业务约束：单用户活跃持仓最多 20 条，持股数 >= 100 股（1 手起）。
-- =========================================================

USE cash_cow;

CREATE TABLE IF NOT EXISTS user_holdings (
  openid     VARCHAR(64)    NOT NULL COMMENT '用户 OpenID',
  company_id VARCHAR(32)    NOT NULL COMMENT '公司标识',
  shares     DECIMAL(20, 4) NOT NULL COMMENT '当前持股数（>= 100 股）',
  sort_order INT            NOT NULL DEFAULT 0 COMMENT '展柜摆放顺序（支持拖拽排序）',
  created_at DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (openid, company_id),
  INDEX idx_user_sort (openid, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户层：实时持仓与展柜顺序';

-- =========================================================
-- 示例数据
--
-- | openid           | company_id | shares     | sort_order |
-- | dev-openid-local | moutai     | 900.0000   | 0          |
-- | dev-openid-local | cmb        | 15000.0000 | 1          |
-- | dev-openid-local | midea      | 3000.0000  | 2          |
-- | dev-openid-local | cypc       | 10000.0000 | 3          |
-- | dev-openid-local | yili       | 3000.0000  | 4          |
-- =========================================================
