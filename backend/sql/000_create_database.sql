-- =========================================================
-- 000 · 初始化数据库（MySQL 8.0）
-- 精度红线：所有金额、股数、比率均使用 DECIMAL，严禁 FLOAT/DOUBLE
-- =========================================================

CREATE DATABASE IF NOT EXISTS cash_cow
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
