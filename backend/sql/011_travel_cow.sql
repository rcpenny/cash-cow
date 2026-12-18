-- =========================================================
-- 011 · 旅行奶牛出差状态与明信片图鉴表（用户层 · 异步惊喜系统）
-- 用途：支持「公仔自主出门打工留纸条」与「明信片信箱 / SSR 串门合照图鉴」。
-- =========================================================

USE cash_cow;

CREATE TABLE IF NOT EXISTS user_trips (
  openid             VARCHAR(64)  NOT NULL COMMENT '用户 OpenID',
  company_id         VARCHAR(32)  NOT NULL COMMENT '出差中的公仔公司标识',
  charm_id           VARCHAR(32)  NOT NULL DEFAULT 'ticket' COMMENT '携带行囊干粮（notebook / ticket / amulet）',
  note               VARCHAR(255) NOT NULL COMMENT '留在展柜空位上的复古便利贴纸条',
  departed_at        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '出发时间',
  expected_return_at DATETIME     NULL COMMENT '预计凯旋时间（供懒计算调度引擎使用）',
  PRIMARY KEY (openid, company_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户层：旅行奶牛当前出差状态';

CREATE TABLE IF NOT EXISTS user_postcards (
  id          VARCHAR(64)  PRIMARY KEY COMMENT '明信片实例 UID',
  openid      VARCHAR(64)  NOT NULL COMMENT '用户 OpenID',
  template_id VARCHAR(64)  NOT NULL COMMENT '明信片模板 ID（或未来公开情报 ID）',
  charm_used  VARCHAR(32)  NOT NULL DEFAULT '' COMMENT '触发掉落的行囊名称',
  is_new      TINYINT(1)   NOT NULL DEFAULT 1 COMMENT '1=未读（信箱红点），0=已读',
  received_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '收到明信片时间',
  INDEX idx_user_postcards (openid, received_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户层：收到的实业明信片与 SSR 图鉴';

-- =========================================================
-- 示例数据
--
-- [user_trips]
-- | openid           | company_id | charm_id | note                                             | departed_at         |
-- | dev-openid-local | midea      | ticket   | 今年夏天太热，我去顺德码头催一批空调货柜发货！   | 2026-12-18 09:30:00 |
--
-- [user_postcards]
-- | id        | openid           | template_id         | charm_used | is_new | received_at         |
-- | init-pc-1 | dev-openid-local | pc-moutai-chongyang | 草根调研本 | 1      | 2026-12-10 18:00:00 |
-- =========================================================
