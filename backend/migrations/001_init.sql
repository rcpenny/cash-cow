-- CASH COW · MySQL 8.0 生产建表 DDL（严格遵循 tech-design.md 精度红线：全 DECIMAL，禁止 FLOAT/DOUBLE）

CREATE DATABASE IF NOT EXISTS cash_cow DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE cash_cow;

-- 1. 公共事实层：严选公司名录
CREATE TABLE IF NOT EXISTS companies (
  id              VARCHAR(32)    PRIMARY KEY,
  code            VARCHAR(24)    NOT NULL UNIQUE,
  name            VARCHAR(64)    NOT NULL,
  alias           VARCHAR(64)    NOT NULL,
  sector          VARCHAR(64)    NOT NULL,
  total_shares    DECIMAL(20, 0) NOT NULL,
  revenue_cny     DECIMAL(20, 2) NOT NULL,
  net_profit_cny  DECIMAL(20, 2) NOT NULL,
  dividend_cny    DECIMAL(20, 2) NOT NULL,
  employees       INT            NOT NULL DEFAULT 0,
  physical_json   JSON           NOT NULL COMMENT '差异化实物产出公式与单位',
  atlas_json      JSON           NOT NULL COMMENT '中国实业版图坐标与省市',
  admission_note  VARCHAR(255)   NOT NULL DEFAULT '',
  updated_at      DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. 公共事实层：公共经营事件库（分红 / 回购 / 经营大事件，核心锚点：股权登记日）
CREATE TABLE IF NOT EXISTS public_events (
  id              VARCHAR(64)    PRIMARY KEY,
  company_id      VARCHAR(32)    NOT NULL,
  event_type      ENUM('dividend','buyback','milestone') NOT NULL,
  record_date     DATE           NOT NULL COMMENT '股权登记日 / 事件发生日',
  title           VARCHAR(128)   NOT NULL,
  payload_json    JSON           NOT NULL COMMENT '分红比例/每股派息/回购注销比例等',
  created_at      DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_company_date (company_id, record_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. 用户层：用户表（基础信息与 20 孔打孔卡额度）
CREATE TABLE IF NOT EXISTS users (
  openid             VARCHAR(64)    PRIMARY KEY,
  unionid            VARCHAR(64)    NULL,
  purchased_batches  INT            NOT NULL DEFAULT 0 COMMENT '已购买的 ¥20/4槽 批次',
  vault_spent_cny    DECIMAL(16, 2) NOT NULL DEFAULT 0.00,
  created_at         DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at         DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. 用户层：持仓表（当前实时持仓与展柜排序）
CREATE TABLE IF NOT EXISTS user_holdings (
  openid        VARCHAR(64)    NOT NULL,
  company_id    VARCHAR(32)    NOT NULL,
  shares        DECIMAL(20, 4) NOT NULL,
  sort_order    INT            NOT NULL DEFAULT 0,
  buy_reason    VARCHAR(280)   NOT NULL DEFAULT '' COMMENT '买入理由时间胶囊（≤140字）',
  punched_at    DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '最近一次打孔时间（UTC）',
  undo_deadline DATETIME       NULL COMMENT '10 秒反悔撤销截止时间（UTC）',
  created_at    DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (openid, company_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 5. 用户层：打孔表（巴菲特 20 孔投资打孔卡不可逆记录）
CREATE TABLE IF NOT EXISTS punch_history (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  openid        VARCHAR(64)     NOT NULL,
  hole_index    INT             NOT NULL DEFAULT 0 COMMENT '用户维度 1-based 打孔序号（1..20+）',
  company_id    VARCHAR(32)     NOT NULL,
  company_code  VARCHAR(24)     NOT NULL,
  company_name  VARCHAR(64)     NOT NULL,
  buy_reason    VARCHAR(280)    NOT NULL DEFAULT '' COMMENT '打孔时封存的买入理由时间胶囊（≤140字）',
  punched_date  DATE            NOT NULL,
  punched_at    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '精确打孔时间（UTC）',
  undo_deadline DATETIME        NULL COMMENT '10 秒反悔撤销截止时间（UTC）',
  is_active     TINYINT(1)      NOT NULL DEFAULT 1 COMMENT '0 表示已移出但孔不可逆',
  removed_at    DATETIME        NULL COMMENT '常规移出时间（is_active=0 时有值）',
  created_at    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_punches (openid, created_at),
  INDEX idx_user_company_active (openid, company_id, is_active),
  INDEX idx_user_hole (openid, hole_index)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
