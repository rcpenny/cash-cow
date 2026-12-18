-- =========================================================
-- 002 · 汇率表（公共事实层）
-- 用途：公司维度金额按原币存储，集团汇总时按此表折算为 CNY。
--      CNY 不入表，折算时按 1 处理；由定时任务每天定期拉取并覆盖更新最新汇率。
-- =========================================================

USE cash_cow;

CREATE TABLE IF NOT EXISTS fx_rates (
  currency    CHAR(3)        NOT NULL COMMENT '外币代码，如 HKD / USD',
  rate_to_cny DECIMAL(12, 6) NOT NULL COMMENT '1 单位外币 = ? 人民币（最新汇率）',
  created_at  DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (currency),
  CONSTRAINT chk_fx_not_cny  CHECK (currency <> 'CNY'),
  CONSTRAINT chk_fx_positive CHECK (rate_to_cny > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='公共事实层：外币兑人民币最新汇率';
