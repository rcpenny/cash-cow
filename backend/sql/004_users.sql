-- =========================================================
-- 004 · 用户基础与 20 孔打孔卡额度表（用户层）
-- 鉴权：微信云托管内网自动透传 X-WX-OPENID，无需自建密码表。
-- =========================================================

USE cash_cow;

CREATE TABLE IF NOT EXISTS users (
  openid            VARCHAR(64)    PRIMARY KEY COMMENT '微信小程序 OpenID',
  unionid           VARCHAR(64)    NULL COMMENT '微信开放平台 UnionID（可选）',
  purchased_batches INT            NOT NULL DEFAULT 0 COMMENT '已购买的 ¥20/4槽 批次（总槽位 = 4 + batches * 4，上限 20）',
  vault_spent_cny   DECIMAL(16, 2) NOT NULL DEFAULT 0.00 COMMENT '奥马哈金库累计已分配分红金额（人民币）',
  first_punched_at  DATE           NULL COMMENT '首次打下第 1 孔的日期，用于计算「控股第 X 天」',
  created_at        DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户层：基础档案与打孔卡额度';

-- =========================================================
-- 示例数据
--
-- | openid            | unionid | purchased_batches | vault_spent_cny | first_punched_at |
-- | dev-openid-local  | NULL    | 1                 | 3600.00         | 2025-01-01       |
-- =========================================================
