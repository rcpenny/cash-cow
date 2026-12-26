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
  ('moutai', '600519.SH', '贵州茅台', '茅台镇名酒厂', 2, 1, 1250081601,
   'CNY', 174433934764.98, 0.9005, 82160746371.45, 105089651604.89,
   'CNY', 67034663290.79, '2026Q3',
   34992, JSON_OBJECT('unitName','瓶飞天茅台','shortUnit','瓶','totalOutput',99403200),
   '连续 20+ 年现金分红 · 自由现金流充沛 · 实施回购注销'),
  ('wuliangye', '000858.SZ', '五粮液', '宜宾浓香酒厂', 2, 2, 3881608005,
   'CNY', 42749256079.60, 0.8065, 12190352881.36, 368330585.55,
   'CNY', 10013326722.70, '2026Q3',
   25216, JSON_OBJECT('unitName','瓶主品牌五粮液','shortUnit','瓶','totalOutput',41244600),
   '连续 20+ 年现金分红 · 2024-2026 明确 200 亿保底分红承诺'),
  ('cmb', '600036.SH', '招商银行', '精品私人银行', 3, 3, 25219845601,
   'CNY', 350964000000.00, NULL, 152885000000.00, NULL,
   'CNY', 50843208731.62, '2026Q3',
   121585, JSON_OBJECT('unitName','万元贷款规模','shortUnit','万贷','totalOutput',725805800,'depositsTotal',983613000),
   '连续 20+ 年稳定分红 · 分红率 >= 35% · 零售金融护城河'),
  ('midea', '000333.SZ', '美的集团', '家电科技工厂', 4, 4, 7630380988,
   'CNY', 462873360000.00, 0.2640, 47455399000.00, 26928249000.00,
   'CNY', 32746258340.60, '2026Q3',
   198570, JSON_OBJECT('unitName','台美的空调','shortUnit','台','totalOutput',71830000),
   '连续 10+ 年高比例分红 · 持续大额回购注销 · FCF 充沛'),
  ('cypc', '600900.SH', '长江电力', '三峡梯级水电站', 7, 5, 24468217716,
   'CNY', 83556869408.73, 0.6072, 32653763204.87, 42004766778.08,
   'CNY', 24468217716.00, '2026Q3',
   4850, JSON_OBJECT('unitName','度清洁水电','shortUnit','度','totalOutput',295000000000),
   '章程承诺分红率 >= 70% · 永续类公用事业现金流'),
  ('shenhua', '601088.SH', '中国神华', '一体化能源矿山', 1, 6, 21689434304,
   'CNY', 319296000000.00, 0.3511, 54472000000.00, 36912000000.00,
   'CNY', 43595762951.04, '2026Q3',
   83000, JSON_OBJECT('unitName','吨优质商品煤','shortUnit','吨','totalOutput',327000000),
   '连续高分红（分红率 > 70%）· 煤电路港一体化护城河'),
  ('tencent', '00700.HK', '腾讯控股', '数字生态与云总部', 5, 7, 9090558139,
   'CNY', 802950000000.00, 0.5679, 235987000000.00, 223188000000.00,
   'HKD', 48179958136.70, '2026Q3',
   105000, JSON_OBJECT('unitName','位微信日常用户','shortUnit','位用户','totalOutput',1380000000),
   '现金分红 + 800 亿港元级回购注销 · 超级国民级数字基建'),
  ('yili', '600887.SH', '伊利股份', '呼伦贝尔大牧场', 2, 8, 6325360667,
   'CNY', 119180806917.32, 0.3514, 9942834032.29, 17453467277.93,
   'CNY', 8349476080.44, '2026Q3',
   62000, JSON_OBJECT('unitName','箱草原纯牛奶','shortUnit','箱','totalOutput',3500000000),
   '连续多年高比例现金分红（分红率 > 70%）· 日常刚需消费现金流')
ON DUPLICATE KEY UPDATE
  sector = VALUES(sector),
  sub_sector = VALUES(sub_sector),
  total_shares = VALUES(total_shares),
  report_currency = VALUES(report_currency),
  ttm_revenue = VALUES(ttm_revenue),
  ttm_gross_margin = VALUES(ttm_gross_margin),
  ttm_net_profit = VALUES(ttm_net_profit),
  ttm_free_cash_flow = VALUES(ttm_free_cash_flow),
  dividend_currency = VALUES(dividend_currency),
  ttm_dividend = VALUES(ttm_dividend),
  ttm_updated_quarter = VALUES(ttm_updated_quarter);

-- 1b. 汇率（由 sync_fx_rates 同步：2026-12-21）
INSERT INTO fx_rates (currency, rate_to_cny) VALUES
  ('HKD', 0.856999),
  ('USD', 6.713482)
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


-- 严选公司经营动态（2026年11月-12月：美的集团 + 贵州茅台已审核发布）
INSERT INTO company_events (
  id, company_id, category, event_date,
  fact_summary, owner_take,
  dividend_per_share, dividend_currency, buyback_cancel_pct,
  source_name, source_url, status
) VALUES
(1, 'midea',  'mgmt',    '2026-12-24',
 '何享健将 3,000 万股（28.4 亿）内部转入「广东辰略」，年约 1.29 亿分红永续定向研发，非减持。',
 '实控人没往外减持，而是把这笔分红划去专做基础研发，这份长期心思对小股东挺友好。',
 NULL, NULL, NULL, '深交所公告', NULL, 'published'),
(2, 'moutai', 'capital', '2026-12-18',
 '2026 年中期分红派发落地，每股派现 25.60 元、合计派发 320.02 亿元，创中期分红新高。',
 '年底大红包破纪录啦！320 亿真现金直接打进账，当这帮酿酒人的老板实在太踏实了！',
 25.6000, 'CNY', NULL, '上交所公告', NULL, 'published'),
(3, 'moutai', 'mgmt',    '2026-12-14',
 '市场工作会定调 2027 渠道转型，推行低库存考核与社会渠道「赛马」机制，紧盯真实动销。',
 '行情冷也不靠压货灌水，老老实实盯紧低库存和真实开瓶——帮咱看厂的管理层很清醒！',
 NULL, NULL, NULL, '证券时报 / 茅台市场工作会', NULL, 'published'),
(4, 'midea',  'capital', '2026-12-11',
 '121.06 亿回购收官，1.48 亿股正式注销，总股本由 76.31 亿降至 74.82 亿股。',
 '一分钱没多掏，咱手里美的的持股比例直接白涨 1.95%，这波注销式回购太解气了！',
 NULL, NULL, 1.950, '深交所公告', NULL, 'published'),
(5, 'moutai', 'mgmt',    '2026-11-28',
 '北京、上海等多家历史合资贸易公司启动清算注销，配额统一收回茅台销售公司直管。',
 '把历史中间商清干净，以前漏出去的渠道利润终于全收回来，归咱全体股东了！',
 NULL, NULL, NULL, '36氪 / 公开工商信息', NULL, 'published'),
(6, 'midea',  'product', '2026-11-18',
 '免打孔分体空调 PortaSplit 与 R290 环保系列亮相西班牙暖通展，欧洲本地化渠道持续扩张。',
 '咱家的免打孔空调在欧洲卖到断货、二手还溢价，老外排着队给咱厂子买单的感觉太爽了！',
 NULL, NULL, NULL, 'Midea 官网 / 西班牙 C&R 展', NULL, 'published')
ON DUPLICATE KEY UPDATE
  fact_summary = VALUES(fact_summary),
  owner_take   = VALUES(owner_take),
  status       = VALUES(status);
