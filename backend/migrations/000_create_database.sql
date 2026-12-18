-- CASH COW · MySQL 8.0 初始化数据库
-- 严格遵循 tech-design.md 精度红线：全 DECIMAL，禁止 FLOAT/DOUBLE

CREATE DATABASE IF NOT EXISTS cash_cow
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
