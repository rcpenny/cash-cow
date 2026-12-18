-- =========================================================
-- 003 · 公共经营事件库（公共事实层：分红 / 回购 / 经营大事件）
-- 核心锚点：record_date（股权登记日），后端按登记日反查用户真实持股算分红。
-- =========================================================

USE cash_cow;

CREATE TABLE IF NOT EXISTS public_events (
  id              VARCHAR(64)  PRIMARY KEY COMMENT '事件唯一 ID，如 moutai-div-2026-final',
  company_id      VARCHAR(32)  NOT NULL COMMENT '公司标识',
  event_type      ENUM('dividend','buyback','milestone') NOT NULL COMMENT '事件类型',
  record_date     DATE         NOT NULL COMMENT '股权登记日 / 公告发生日',
  ex_dividend_date DATE        NULL COMMENT '除权除息日（分红事件适用，供未来分红日历展示）',
  payout_date     DATE         NULL COMMENT '现金派息日（分红事件适用）',
  title           VARCHAR(128) NOT NULL COMMENT '事件标题',
  payload_json    JSON         NOT NULL COMMENT '结构化参数：每股派息/分红占比/回购注销比例/大事件摘要',
  source_name     VARCHAR(64)  NOT NULL DEFAULT '上市公司公开公告' COMMENT '信息来源',
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_company_date (company_id, record_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='公共事实层：分红/回购/经营大事件库';

-- =========================================================
-- 示例数据
--
-- | id                     | company_id | event_type | record_date | ex_dividend_date | payout_date | title              | payload_json                                                        |
-- | moutai-div-2026-final  | moutai     | dividend   | 2026-06-17  | 2026-06-18       | 2026-06-18  | 2025年度期末派息   | {"dps_cny": 27.624, "ratio": 0.539, "label": "年度期末派息"}        |
-- | midea-bb-2026          | midea      | buyback    | 2026-11-12  | NULL             | NULL        | 年度回购注销       | {"cancel_pct": 0.90, "total_amount_cny": 5000000000}                |
-- | cypc-ev-2026q3         | cypc       | milestone  | 2026-10-12  | NULL             | NULL        | 汛期六库联调增发   | {"tag": "经营动态", "summary": "长江流域来水改善，节水增发显著"}    |
-- =========================================================
