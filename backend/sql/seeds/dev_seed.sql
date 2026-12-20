-- =========================================================
-- CASH COW · 开发环境种子数据（MySQL 8.0 可直接执行）
-- 依赖：先依次执行 backend/sql/000_*.sql ~ 004_*.sql
-- =========================================================

USE cash_cow;

-- 1. 严选 8 家现金牛公司（核心 5 家已按 2025 年报 + 2026 三季报滚算 2026Q3 TTM）
-- 编码：sector 1 能源 / 2 消费 / 3 金融 / 4 工业 / 5 科技
--       sub_sector 1 高端白酒 / 2 浓香白酒 / 3 零售金融 / 4 智能制造 / 5 水力发电 / 6 能源矿山 / 7 数字科技 / 8 乳业牧场
-- 注：腾讯财报官方呈报货币为 CNY，股息以 HKD 派发（每股 5.30 港元 × 9,120,235,999 股）
INSERT INTO companies (
  id, code, name, alias, sector, sub_sector, total_shares,
  report_currency, ttm_revenue, ttm_gross_margin, ttm_net_profit, ttm_free_cash_flow,
  dividend_currency, ttm_dividend, ttm_updated_quarter,
  employee_cnt, physical_json, admission_note
) VALUES
  ('moutai', '600519.SH', '贵州茅台', '茅台镇名酒厂', 2, 1, 1252270215,
   'CNY', 174434000000.00, 0.8998, 82160000000.00, 104256000000.00,
   'CNY', 65034000000.00, '2026Q3',
   34992, JSON_OBJECT('unitName','瓶飞天茅台','shortUnit','瓶','totalOutput',99403200),
   '连续 20+ 年现金分红 · 自由现金流充沛 · 实施回购注销'),
  ('wuliangye', '000858.SZ', '五粮液', '宜宾浓香酒厂', 2, 2, 3881608005,
   'CNY', 42750000000.00, 0.7934, 12190000000.00, 139000000.00,
   'CNY', 20014000000.00, '2026Q3',
   25216, JSON_OBJECT('unitName','瓶主品牌五粮液','shortUnit','瓶','totalOutput',41244600),
   '连续 20+ 年现金分红 · 2024-2026 明确 200 亿保底分红承诺'),
  ('cmb', '600036.SH', '招商银行', '精品私人银行', 3, 3, 25219845601,
   'CNY', 350958000000.00, NULL, 152889000000.00, NULL,
   'CNY', 50843000000.00, '2026Q3',
   121585, JSON_OBJECT('unitName','万元贷款规模','shortUnit','万贷','totalOutput',725805800,'depositsTotal',983613000),
   '连续 20+ 年稳定分红 · 分红率 >= 35% · 零售金融护城河'),
  ('midea', '000333.SZ', '美的集团', '家电科技工厂', 4, 4, 7597145346,
   'CNY', 462810000000.00, 0.2565, 47455000000.00, 25325000000.00,
   'CNY', 32668000000.00, '2026Q3',
   198570, JSON_OBJECT('unitName','台美的空调','shortUnit','台','totalOutput',71830000),
   '连续 10+ 年高比例分红 · 持续大额回购注销 · FCF 充沛'),
  ('cypc', '600900.SH', '长江电力', '三峡梯级水电站', 7, 5, 24468217716,
   'CNY', 86500000000.00, 0.5850, 34200000000.00, 42500000000.00,
   'CNY', 24000000000.00, '2026Q3',
   4850, JSON_OBJECT('unitName','度清洁水电','shortUnit','度','totalOutput',295000000000),
   '章程承诺分红率 >= 70% · 永续类公用事业现金流'),
  ('shenhua', '601088.SH', '中国神华', '一体化能源矿山', 1, 6, 19868519955,
   'CNY', 338000000000.00, 0.3480, 58600000000.00, 64000000000.00,
   'CNY', 44900000000.00, '2026Q3',
   83000, JSON_OBJECT('unitName','吨优质商品煤','shortUnit','吨','totalOutput',327000000),
   '连续高分红（分红率 > 70%）· 煤电路港一体化护城河'),
  ('tencent', '00700.HK', '腾讯控股', '数字生态与云总部', 5, 7, 9120235999,
   'CNY', 802016000000.00, 0.5665, 236469000000.00, 37028000000.00,
   'HKD', 48337250794.70, '2026Q3',
   105000, JSON_OBJECT('unitName','位微信日常用户','shortUnit','位用户','totalOutput',1380000000),
   '现金分红 + 800 亿港元级回购注销 · 超级国民级数字基建'),
  ('yili', '600887.SH', '伊利股份', '呼伦贝尔大牧场', 2, 8, 6366000000,
   'CNY', 115800000000.00, 0.3380, 10800000000.00, 11400000000.00,
   'CNY', 7760000000.00, '2026Q3',
   62000, JSON_OBJECT('unitName','箱草原纯牛奶','shortUnit','箱','totalOutput',3500000000),
   '连续多年高比例现金分红（分红率 > 70%）· 日常刚需消费现金流')
ON DUPLICATE KEY UPDATE
  sector = VALUES(sector),
  sub_sector = VALUES(sub_sector),
  report_currency = VALUES(report_currency),
  ttm_revenue = VALUES(ttm_revenue),
  ttm_gross_margin = VALUES(ttm_gross_margin),
  ttm_net_profit = VALUES(ttm_net_profit),
  ttm_free_cash_flow = VALUES(ttm_free_cash_flow),
  dividend_currency = VALUES(dividend_currency),
  ttm_dividend = VALUES(ttm_dividend),
  ttm_updated_quarter = VALUES(ttm_updated_quarter);

-- 1b. 汇率（2026-12 市场中间价参考：1 HKD ≈ 0.8562 CNY）
INSERT INTO fx_rates (currency, rate_to_cny) VALUES
  ('HKD', 0.856200)
ON DUPLICATE KEY UPDATE rate_to_cny = VALUES(rate_to_cny);

-- 2. 演示用户与初始 5 家打孔席位 + 持仓（含港股腾讯，覆盖 CNY + HKD 汇总场景）
INSERT INTO users (user_id, openid, punch_capacity)
VALUES (1, 'dev-openid-local', 8)
ON DUPLICATE KEY UPDATE punch_capacity = VALUES(punch_capacity), updated_at = CURRENT_TIMESTAMP;

INSERT INTO user_punches (user_id, company_id, buy_reason) VALUES
  (1, 'moutai',    '赤水河稀缺产区与顶级现金流，准备拿十年。'),
  (1, 'wuliangye', '浓香龙头分红稳健，估值合理。'),
  (1, 'cmb',       '零售之王，高分红率持续回报股东。'),
  (1, 'midea',     '全球制造效率标杆，分红回购两手抓。'),
  (1, 'tencent',   '超级国民级数字基建，持续现金分红与大额回购注销。')
ON DUPLICATE KEY UPDATE buy_reason = VALUES(buy_reason);

INSERT INTO user_holdings (user_id, company_id, shares) VALUES
  (1, 'moutai',    900),
  (1, 'wuliangye', 4800),
  (1, 'cmb',       15000),
  (1, 'midea',     3000),
  (1, 'tencent',   1500)
ON DUPLICATE KEY UPDATE shares = VALUES(shares);
