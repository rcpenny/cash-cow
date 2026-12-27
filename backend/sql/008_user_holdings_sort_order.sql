-- =========================================================
-- 008 · 为 user_holdings 补充展柜排序字段
-- 用途：持久化用户在藏品页拖拽调整后的在持公司展示顺序。
-- =========================================================

ALTER TABLE user_holdings
  ADD COLUMN sort_order INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '展柜在持公司拖拽排序序号（升序）' AFTER shares;
