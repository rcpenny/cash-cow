-- ============================================================================
-- 007_company_events.sql
-- 公共层：严选现金牛公司经营动态与集团电报（人工审核发布，供「动态」Tab 消费）
-- ============================================================================

CREATE TABLE IF NOT EXISTS company_events (
  id                  BIGINT UNSIGNED AUTO_INCREMENT COMMENT '主键 ID',
  company_id          VARCHAR(32)     NOT NULL       COMMENT '公司标识（关联 companies.id）',
  category            VARCHAR(16)     NOT NULL       COMMENT '分类：capital(资本配置) / product(实业产品) / mgmt(管理与治理)',
  event_date          DATE            NOT NULL       COMMENT '事件发生/公告日期',
  fact_summary        VARCHAR(120)    NOT NULL       COMMENT '客观事实一句话（建议 ≤ 50 字）',
  owner_take          VARCHAR(120)    NOT NULL       COMMENT '所有者视角短评（建议 ≤ 50 字，实事求是）',
  dividend_per_share  DECIMAL(12,4)   NULL           COMMENT '每股现金分红原币（用于按持股算个人落袋，可选）',
  dividend_currency   CHAR(3)         NULL           COMMENT '分红币种：CNY / HKD / USD',
  buyback_cancel_pct  DECIMAL(6,3)    NULL           COMMENT '注销股本占比（%，如 1.950 表示增厚约 1.95%，可选）',
  source_name         VARCHAR(64)     NOT NULL       COMMENT '公开信源名称（如 深交所公告 / 晚点 LatePost）',
  source_url          VARCHAR(512)    NULL           COMMENT '原文链接（可选）',
  status              VARCHAR(16)     NOT NULL DEFAULT 'draft' COMMENT 'draft(草稿待审) / published(已发布)',
  created_at          DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间（UTC）',
  updated_at          DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间（UTC）',
  PRIMARY KEY (id),
  KEY idx_status_date (status, event_date, id),
  KEY idx_company_date (company_id, event_date, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='公共层：严选公司经营动态（集团电报）';
