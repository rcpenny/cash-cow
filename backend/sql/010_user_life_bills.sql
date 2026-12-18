-- =========================================================
-- 010 · 奥马哈金库生活账单表（用户层 · 实业替我买单）
-- 用途：记录用户自定义的年度生活支出，并用已签收分红覆盖盖章。
-- =========================================================

USE cash_cow;

CREATE TABLE IF NOT EXISTS user_life_bills (
  id                 VARCHAR(64)    PRIMARY KEY COMMENT '账单 ID',
  openid             VARCHAR(64)    NOT NULL COMMENT '用户 OpenID',
  title              VARCHAR(64)    NOT NULL COMMENT '账单名称，如 全年咖啡与鲜奶自由',
  emoji              VARCHAR(16)    NOT NULL DEFAULT '🧾' COMMENT '展示图标',
  annual_amount_cny  DECIMAL(14, 2) NOT NULL COMMENT '年度目标金额（人民币）',
  paid_amount_cny    DECIMAL(14, 2) NOT NULL DEFAULT 0.00 COMMENT '已由分红覆盖金额（人民币）',
  paid_by_company_id VARCHAR(32)    NULL COMMENT '最近一笔买单赞助公司标识',
  created_at         DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at         DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user_bills (openid, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户层：奥马哈金库生活账单';

-- =========================================================
-- 示例数据
--
-- | id           | openid           | title                | emoji | annual_amount_cny | paid_amount_cny | paid_by_company_id |
-- | bill-coffee  | dev-openid-local | 全年咖啡与鲜奶自由   | ☕    | 3600.00           | 3600.00         | moutai             |
-- | bill-utility | dev-openid-local | 家庭水电燃气物业费   | 💡    | 9600.00           | 0.00            | NULL               |
-- =========================================================
