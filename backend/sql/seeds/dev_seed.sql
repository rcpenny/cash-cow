-- =========================================================
-- dev_seed.sql · 本地开发种子数据（幂等可重复执行）
-- 21 家严选 A 股现金牛（中证 A50 交集 + 核心高分红龙头，2026Q3 真实 TTM，全 CNY）
-- =========================================================

USE cash_cow;

INSERT INTO fx_rates (currency, rate_to_cny) VALUES
  ('CNY', 1.000000),
  ('HKD', 0.920000),
  ('USD', 7.200000)
ON DUPLICATE KEY UPDATE
  rate_to_cny = VALUES(rate_to_cny);

INSERT INTO companies (
  id, code, name, alias, sector, sub_sector, total_shares, report_currency,
  ttm_revenue, ttm_gross_margin, ttm_roic, ttm_roe, ttm_net_profit, ttm_free_cash_flow,
  dividend_currency, ttm_dividend, ttm_updated_quarter, employee_cnt, physical_json,
  admission_note, is_cash_cow
) VALUES
  ('moutai', '600519.SH', '贵州茅台', '茅台镇名酒厂', 2, 1, 1250081601, 'CNY', 174433934764.98, 0.9005, 0.3142, 0.3253, 82160746371.45, 105089651604.89, 'CNY', 67034663290.79, '2026Q3', 34992, '{"unitName":"瓶飞天茅台","shortUnit":"瓶","totalOutput":99403200}', '连续 20+ 年现金分红 · 自由现金流充沛 · 实施回购注销', 1),
  ('wuliangye', '000858.SZ', '五粮液', '宜宾浓香酒厂', 2, 2, 3881608005, 'CNY', 42749256079.60, 0.8065, 0.0512, 0.0689, 12190352881.36, 368330585.55, 'CNY', 10013326722.70, '2026Q3', 25216, '{"unitName":"瓶主品牌五粮液","shortUnit":"瓶","totalOutput":41244600}', '连续 20+ 年现金分红 · 2024-2026 明确 200 亿保底分红承诺', 1),
  ('yili', '600887.SH', '伊利股份', '呼伦贝尔大牧场', 2, 8, 6325360667, 'CNY', 119180806917.32, 0.3514, 0.0988, 0.2087, 9942834032.29, 17453467277.93, 'CNY', 8349476080.44, '2026Q3', 62000, '{"unitName":"箱草原纯牛奶","shortUnit":"箱","totalOutput":3500000000}', '连续多年高比例现金分红（分红率 > 70%）· 日常刚需消费现金流', 1),
  ('cmb', '600036.SH', '招商银行', '精品私人银行', 3, 3, 25219845601, 'CNY', 350964000000.00, NULL, NULL, 0.1344, 152885000000.00, NULL, 'CNY', 50843208731.62, '2026Q3', 121585, '{"unitName":"万元贷款规模","shortUnit":"万贷","totalOutput":725805800,"depositsTotal":983613000}', '连续 20+ 年稳定分红 · 分红率 >= 35% · 零售金融护城河', 1),
  ('abc', '601288.SH', '农业银行', '县域金融大金库', 3, 9, 349983033873, 'CNY', 793242000000.00, NULL, NULL, 0.1016, 306728000000.00, NULL, 'CNY', 90890593896.82, '2026Q3', NULL, '{"unitName":"万元信贷投放","shortUnit":"万贷","totalOutput":2490000000,"depositsTotal":3030000000}', '县域网点护城河 · 连续多年稳定 30% 现金分红率', 1),
  ('pingan', '601318.SH', '中国平安', '综合金融保险塔', 3, 10, 18107641995, 'CNY', 945700000000.00, NULL, NULL, 0.1400, 98567000000.00, NULL, 'CNY', 49433862646.35, '2026Q3', NULL, '{"unitName":"万元保单服务","shortUnit":"万保","totalOutput":1650000000,"depositsTotal":560000000}', '综合金融与寿险龙头 · 连续十余年现金分红稳步增长', 1),
  ('shenhua', '601088.SH', '中国神华', '一体化能源矿山', 1, 6, 21689434304, 'CNY', 319296000000.00, 0.3511, 0.0988, 0.1276, 54472000000.00, 36912000000.00, 'CNY', 43595762951.04, '2026Q3', 83000, '{"unitName":"吨优质商品煤","shortUnit":"吨","totalOutput":327000000}', '连续高分红（分红率 > 70%）· 煤电路港一体化护城河', 1),
  ('cnooc', '600938.SH', '中国海油', '海上油气钻井台', 1, 11, 47529953984, 'CNY', 441291000000.00, 0.5287, 0.1391, 0.1564, 139229000000.00, 121418000000.00, 'CNY', 61411077045.03, '2026Q3', NULL, '{"unitName":"桶油当量产出","shortUnit":"桶","totalOutput":720000000}', '桶油成本全球领先 · 承诺高分红下限 · 现金流极厚', 1),
  ('petrochina', '601857.SH', '中国石油', '陆上油气大动脉', 1, 11, 183020977818, 'CNY', 3016470000000.00, 0.2241, 0.0853, 0.1010, 185257000000.00, 168363000000.00, 'CNY', 93340698687.18, '2026Q3', NULL, '{"unitName":"桶油气当量","shortUnit":"桶","totalOutput":1790000000}', '国内最大油气生产商 · 经营现金流强劲 · 分红率超 50%', 1),
  ('midea', '000333.SZ', '美的集团', '家电科技工厂', 4, 4, 7630380988, 'CNY', 462873360000.00, 0.2640, 0.1236, 0.1970, 47455399000.00, 26928249000.00, 'CNY', 32746258340.60, '2026Q3', 198570, '{"unitName":"台美的空调","shortUnit":"台","totalOutput":71830000}', '连续 10+ 年高比例分红 · 持续大额回购注销 · FCF 充沛', 1),
  ('gree', '000651.SZ', '格力电器', '珠海空调制造厂', 4, 4, 5601405741, 'CNY', 160009082519.63, 0.2909, 0.1107, 0.2030, 24815582042.78, 23226141002.20, 'CNY', 16804217223.00, '2026Q3', NULL, '{"unitName":"台格力空调","shortUnit":"台","totalOutput":42000000}', '长期高股息标杆 · 多次大手笔回购注销 · 现金储备厚', 1),
  ('haier', '600690.SH', '海尔智家', '青岛全球白电厂', 4, 4, 9377629650, 'CNY', 290112405389.53, 0.2662, 0.1263, 0.1698, 17178763751.48, 9482986099.25, 'CNY', 8360250609.27, '2026Q3', NULL, '{"unitName":"台海尔冰洗家电","shortUnit":"台","totalOutput":65000000}', '全球白电出海龙头 · 持续提升分红率与回购', 1),
  ('fuyao', '600660.SH', '福耀玻璃', '全球汽车玻璃厂', 4, 13, 2609743532, 'CNY', 46608319522.00, 0.3815, 0.1668, 0.2556, 8254930435.00, 4918175914.00, 'CNY', 5741435770.40, '2026Q3', NULL, '{"unitName":"平方米汽车玻璃","shortUnit":"平米","totalOutput":155000000}', '全球汽车玻璃市占率第一 · 连续 20+ 年高比例分红', 1),
  ('cypc', '600900.SH', '长江电力', '三峡梯级水电站', 7, 5, 24468217716, 'CNY', 83556869408.73, 0.6072, 0.0847, 0.1590, 32653763204.87, 42004766778.08, 'CNY', 24468217716.00, '2026Q3', 4850, '{"unitName":"度清洁水电","shortUnit":"度","totalOutput":295000000000}', '章程承诺分红率 >= 70% · 永续类公用事业现金流', 1),
  ('cmcc', '600941.SH', '中国移动', '国民通信基站网', 5, 15, 21690937654, 'CNY', 1035816000000.00, 0.2734, 0.0920, 0.0990, 127940000000.00, 114033000000.00, 'CNY', 102164981463.95, '2026Q3', NULL, '{"unitName":"位移动通信用户","shortUnit":"位用户","totalOutput":1004000000}', '10 亿级通信基建现金牛 · 承诺分红率提升至 75%+', 1),
  ('ctcc', '601728.SH', '中国电信', '云网宽带基建网', 5, 15, 91507138699, 'CNY', 509754564594.78, 0.2836, 0.0646, 0.0720, 28618872826.12, 62649772525.99, 'CNY', 23004894668.93, '2026Q3', NULL, '{"unitName":"位宽带与移动用户","shortUnit":"位用户","totalOutput":620000000}', '全国固网宽带与天翼云龙头 · 承诺分红率达 75%+', 1),
  ('focus_media', '002027.SZ', '分众传媒', '城市电梯媒体印钞机', 5, 21, 14442199726, 'CNY', 12336610424.27, 0.7064, 0.1546, 0.1828, 3181517920.53, 7232419893.55, 'CNY', 3466127934.24, '2026Q3', NULL, '{"unitName":"块核心楼宇媒体屏","shortUnit":"块","totalOutput":3100000}', '电梯媒体绝对垄断 · 极低资本开支 · 分红率常年 80%–100%', 1),
  ('yunnan_baiyao', '000538.SZ', '云南白药', '百年国药护城河', 6, 16, 1784262603, 'CNY', 42789848196.83, 0.2883, 0.1278, 0.1302, 5198720500.64, 4484050303.72, 'CNY', 2824487700.55, '2026Q3', NULL, '{"unitName":"支白药牙膏与国药","shortUnit":"支","totalOutput":520000000}', '国家保密配方护城河 · 常年高比例现金分红（>80%）', 1),
  ('mindray', '300760.SZ', '迈瑞医疗', '中国医疗器械旗舰', 6, 20, 1211799431, 'CNY', 34545559533.00, 0.5965, 0.1894, 0.2158, 7749908333.00, 9086571971.00, 'CNY', 5078441078.17, '2026Q3', NULL, '{"unitName":"台高端医疗设备","shortUnit":"台","totalOutput":220000}', '全球医疗器械平台型龙头 · 高毛利高 ROE · 一年多次高额分红', 1),
  ('zijin', '601899.SH', '紫金矿业', '全球金铜超级矿山', 9, 18, 26589733140, 'CNY', 378332285134.00, 0.3763, 0.1762, 0.3304, 71439378898.00, 72826661622.00, 'CNY', 21272571697.60, '2026Q3', NULL, '{"unitName":"克矿产黄金","shortUnit":"克","totalOutput":89577000}', '全球矿产铜金巨头 · 逆周期扩产能力强 · 现金分红持续创新高', 1),
  ('wanhua', '600309.SH', '万华化学', '全球聚氨酯化工巨擘', 9, 19, 3130471626, 'CNY', 244875473851.30, 0.1589, 0.0728, 0.1244, 19027891142.27, 16187242709.89, 'CNY', 6448771549.56, '2026Q3', NULL, '{"unitName":"吨聚氨酯化工新材","shortUnit":"吨","totalOutput":5600000}', '全球 MDI 绝对龙头 · 研发与一体化壁垒深厚 · 长期稳定分红', 1)
ON DUPLICATE KEY UPDATE
  total_shares        = VALUES(total_shares),
  ttm_revenue         = VALUES(ttm_revenue),
  ttm_gross_margin    = VALUES(ttm_gross_margin),
  ttm_roic            = VALUES(ttm_roic),
  ttm_roe             = VALUES(ttm_roe),
  ttm_net_profit      = VALUES(ttm_net_profit),
  ttm_free_cash_flow  = VALUES(ttm_free_cash_flow),
  ttm_dividend        = VALUES(ttm_dividend),
  ttm_updated_quarter = VALUES(ttm_updated_quarter),
  employee_cnt        = VALUES(employee_cnt),
  physical_json       = VALUES(physical_json);

-- 本地测试用户（4 家 A 股演示持仓，20 孔全部开放）
INSERT INTO users (user_id, openid, punch_capacity) VALUES
  (1, 'dev-openid-local', 20)
ON DUPLICATE KEY UPDATE openid = VALUES(openid);

INSERT INTO user_punches (user_id, company_id, buy_reason) VALUES
  (1, 'moutai',    '赤水河稀缺产区与顶级现金流，准备拿十年。'),
  (1, 'wuliangye', '浓香龙头分红稳健，估值合理。'),
  (1, 'cmb',       '零售之王，高分红率持续回报股东。'),
  (1, 'midea',     '全球制造效率标杆，分红回购两手抓。')
ON DUPLICATE KEY UPDATE buy_reason = VALUES(buy_reason);

INSERT INTO user_holdings (user_id, company_id, shares) VALUES
  (1, 'moutai',    900),
  (1, 'wuliangye', 4800),
  (1, 'cmb',       15000),
  (1, 'midea',     3000)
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
