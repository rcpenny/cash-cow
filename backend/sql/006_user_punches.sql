-- =========================================================
-- 006 · 用户 20 孔打孔席位表（用户层）
-- 业务约束：永恒动作；10 秒盲盒冷静期后落库，单用户最多 20 家，清仓不废孔。
-- =========================================================

USE cash_cow;

CREATE TABLE IF NOT EXISTS user_punches (
  id          BIGINT UNSIGNED AUTO_INCREMENT COMMENT '打孔记录主键 ID（按序即为第 1~20 孔）',
  user_id     BIGINT UNSIGNED NOT NULL       COMMENT '用户 ID（关联 users.user_id）',
  company_id  VARCHAR(32)     NOT NULL       COMMENT '公司标识（关联 companies.id）',
  buy_reason  VARCHAR(140)    NULL           COMMENT '买入理由时间胶囊（≤ 140 字）',
  punched_at  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '打孔落印时间',

  PRIMARY KEY (id),
  UNIQUE KEY uk_user_company (user_id, company_id),
  KEY idx_user_punched (user_id, punched_at, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户层：20 孔打孔卡永久席位';
