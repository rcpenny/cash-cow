-- =========================================================
-- CASH COW · 开发环境种子数据（MySQL 8.0 可直接执行）
-- 依赖：先依次执行 backend/sql/000_*.sql ~ 011_*.sql
-- =========================================================

USE cash_cow;

-- 1. 严选 8 家现金牛公司（TTM 最近 4 季度财务缓存）
INSERT INTO companies (
  id, code, name, alias, macro_sector, sector,
  total_shares, ttm_revenue_cny, ttm_gross_margin, ttm_net_profit_cny,
  ttm_free_cash_flow_cny, annual_dividend_cny, ttm_updated_quarter,
  employees, physical_json, admission_note
) VALUES
  (
    'moutai', '600519.SH', '贵州茅台', '茅台镇名酒厂', '消费', '高端白酒',
    1252270215, 172054000000.00, 0.9190, 82320000000.00,
    78500000000.00, 65033000000.00, '2026Q3',
    34992, JSON_OBJECT('type','wine-moutai','unitName','瓶飞天茅台','shortUnit','瓶','totalOutput',99403200),
    '连续 20+ 年现金分红 · 自由现金流覆盖 > 1.2x · 实施回购注销'
  ),
  (
    'wuliangye', '000858.SZ', '五粮液', '宜宾浓香酒厂', '消费', '浓香白酒',
    3881608005, 40529000000.00, 0.7680, 8954000000.00,
    14200000000.00, 20014000000.00, '2026Q3',
    25216, JSON_OBJECT('type','wine-wly','unitName','瓶主品牌五粮液','shortUnit','瓶','totalOutput',41244600),
    '连续 20+ 年现金分红 · 2024-2026 明确 200 亿保底分红承诺'
  ),
  (
    'cmb', '600036.SH', '招商银行', '精品私人银行', '金融', '零售金融',
    25219845601, 337532000000.00, 0.6250, 150181000000.00,
    118000000000.00, 50843000000.00, '2026Q3',
    121600, JSON_OBJECT('type','bank','unitName','万元贷款规模','shortUnit','万贷','totalOutput',725805800,'depositsTotal',983613000),
    '连续 20+ 年稳定分红 · 分红率 >= 35% · 零售金融护城河'
  ),
  (
    'midea', '000333.SZ', '美的集团', '家电科技工厂', '工业', '智能制造',
    7597145346, 458502000000.00, 0.2640, 43945000000.00,
    48200000000.00, 32668000000.00, '2026Q3',
    198570, JSON_OBJECT('type','appliance','unitName','台美的空调','shortUnit','台','totalOutput',71830000),
    '连续 10+ 年高比例分红 · 持续大额回购注销 · FCF 充沛'
  ),
  (
    'cypc', '600900.SH', '长江电力', '三峡梯级水电站', '能源', '水力发电',
    24468217716, 86500000000.00, 0.5850, 34200000000.00,
    42500000000.00, 24000000000.00, '2026Q3',
    4850, JSON_OBJECT('type','hydro','unitName','度清洁水电','shortUnit','度','totalOutput',295000000000),
    '章程承诺分红率 >= 70% · 永续类公用事业现金流'
  ),
  (
    'shenhua', '601088.SH', '中国神华', '一体化能源矿山', '能源', '能源矿山',
    19868519955, 338000000000.00, 0.3480, 58600000000.00,
    64000000000.00, 44900000000.00, '2026Q3',
    83000, JSON_OBJECT('type','energy','unitName','吨优质商品煤','shortUnit','吨','totalOutput',327000000),
    '连续高分红（分红率 > 70%）· 煤电路港一体化护城河'
  ),
  (
    'tencent', '00700.HK', '腾讯控股', '数字生态与云总部', '科技', '数字科技',
    9220000000, 660000000000.00, 0.5280, 194000000000.00,
    165000000000.00, 38000000000.00, '2026Q3',
    105000, JSON_OBJECT('type','tech-cloud','unitName','位微信日常用户','shortUnit','位用户','totalOutput',1380000000),
    '现金分红 + 千亿级回购注销 · 超级国民级数字基建'
  ),
  (
    'yili', '600887.SH', '伊利股份', '呼伦贝尔大牧场', '消费', '乳业牧场',
    6366000000, 115800000000.00, 0.3380, 10800000000.00,
    11400000000.00, 7760000000.00, '2026Q3',
    62000, JSON_OBJECT('type','dairy','unitName','箱草原纯牛奶','shortUnit','箱','totalOutput',3500000000),
    '连续多年高比例现金分红（分红率 > 70%）· 日常刚需消费现金流'
  )
ON DUPLICATE KEY UPDATE
  macro_sector = VALUES(macro_sector),
  ttm_revenue_cny = VALUES(ttm_revenue_cny),
  ttm_gross_margin = VALUES(ttm_gross_margin),
  ttm_net_profit_cny = VALUES(ttm_net_profit_cny),
  ttm_free_cash_flow_cny = VALUES(ttm_free_cash_flow_cny),
  annual_dividend_cny = VALUES(annual_dividend_cny);

-- 2. 演示用户与初始 4 家持仓
INSERT INTO users (openid, purchased_batches, vault_spent_cny, first_punched_at)
VALUES ('dev-openid-local', 0, 0.00, '2025-01-01')
ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP;

INSERT INTO user_holdings (openid, company_id, shares, sort_order) VALUES
  ('dev-openid-local', 'moutai',    900.0000,   0),
  ('dev-openid-local', 'wuliangye', 5000.0000,  1),
  ('dev-openid-local', 'cmb',       15000.0000, 2),
  ('dev-openid-local', 'midea',     3000.0000,  3)
ON DUPLICATE KEY UPDATE shares = VALUES(shares), sort_order = VALUES(sort_order);

-- 3. 初始 4 条打孔记录
INSERT INTO punch_history (openid, hole_index, company_id, company_code, company_name, punched_date, punched_at, reason, is_active) VALUES
  ('dev-openid-local', 1, 'moutai',    '600519.SH', '贵州茅台', '2025-01-01', '2025-01-01 09:30:00', '赤水河稀缺产区与顶级现金流，准备拿十年', 1),
  ('dev-openid-local', 2, 'wuliangye', '000858.SZ', '五粮液',   '2025-01-01', '2025-01-01 09:31:00', '浓香龙头分红稳健，估值合理',             1),
  ('dev-openid-local', 3, 'cmb',       '600036.SH', '招商银行', '2025-01-01', '2025-01-01 09:32:00', '零售之王，高分红率持续回报股东',         1),
  ('dev-openid-local', 4, 'midea',     '000333.SZ', '美的集团', '2025-01-01', '2025-01-01 09:33:00', '全球制造效率标杆，分红回购两手抓',       1);
