-- =========================================================
-- 007 · 巴菲特 20 孔投资打孔卡不可逆记录表（用户层）
-- 规则：已有公司加仓/复投不写新行；删旧置 is_active=0 不返孔；
--      10 分钟宽限期内走 undo 可物理删除该行并退还孔位。
-- =========================================================

USE cash_cow;

CREATE TABLE IF NOT EXISTS punch_history (
  id           BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  openid       VARCHAR(64)      NOT NULL COMMENT '用户 OpenID',
  hole_index   TINYINT UNSIGNED NOT NULL COMMENT '打孔序号（1 ~ 20）',
  company_id   VARCHAR(32)      NOT NULL COMMENT '公司标识',
  company_code VARCHAR(24)      NOT NULL COMMENT '股票代码快照',
  company_name VARCHAR(64)      NOT NULL COMMENT '公司全称快照',
  punched_date DATE             NOT NULL COMMENT '打孔日期（展示用）',
  punched_at   DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '精确打孔时间（用于 10 秒盲盒冷静期 / 10 分钟手滑撤销校验）',
  reason       VARCHAR(255)     NOT NULL DEFAULT '' COMMENT '买入理由时间胶囊（选填）',
  is_active    TINYINT(1)       NOT NULL DEFAULT 1 COMMENT '1=在柜活跃，0=已移出（孔位永久保留不可逆）',
  retired_at   DATETIME         NULL COMMENT '正式移出时间',
  created_at   DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_punches (openid, hole_index)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户层：20 孔投资打孔卡记录';

-- =========================================================
-- 示例数据
--
-- | id | openid           | hole_index | company_id | company_code | company_name | punched_date | reason                                 | is_active |
-- | 1  | dev-openid-local | 1          | moutai     | 600519.SH    | 贵州茅台     | 2025-01-01   | 赤水河稀缺产区与顶级现金流，准备拿十年 | 1         |
-- | 2  | dev-openid-local | 2          | wuliangye  | 000858.SZ    | 五粮液       | 2025-01-01   | 浓香龙头分红稳健，估值合理             | 0         |
-- | 3  | dev-openid-local | 3          | cmb        | 600036.SH    | 招商银行     | 2025-01-01   | 零售之王，高分红率持续回报股东         | 1         |
-- | 4  | dev-openid-local | 4          | midea      | 000333.SZ    | 美的集团     | 2025-01-01   | 全球制造效率标杆，分红回购两手抓       | 1         |
-- | 5  | dev-openid-local | 5          | cypc       | 600900.SH    | 长江电力     | 2026-12-15   | 长江水电永续现金流                     | 1         |
-- =========================================================
