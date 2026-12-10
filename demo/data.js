// 2025 年度报告真实穿透基准数据（单位统一说明见注释）
export const COMPANIES = {
  moutai: {
    id: 'moutai',
    code: '600519.SH',
    name: '贵州茅台',
    alias: '茅台镇名酒厂',
    sector: '高端白酒',
    color: '#9B2C2C',
    accent: '#D4A359',
    defaultShares: 900,
    stepShares: 100,
    totalShares: 1_252_270_215,
    revenue: 172_054_000_000,       // 1720.54 亿
    netProfit: 82_320_000_000,      // 823.20 亿
    totalDividend: 65_033_000_000,  // 650.33 亿 (中期+期末)
    employees: 34_992,
    dividendNote: '分红率约 79%，自由现金流充沛，连续稳定高额派息。',
    dividendWarning: false,
    payoutMonths: [
      { date: '2026-06-18', month: '6月', label: '年度期末派息', ratio: 0.539 },
      { date: '2026-12-08', month: '12月', label: '中期现金派息', ratio: 0.461 },
    ],
    buyback: {
      date: '2026-09-20',
      cancelPct: 0.35,
      totalAmount: 6_000_000_000,
      label: '股份回购注销',
    },
    events: [
      {
        id: 'moutai-ev-1',
        date: '2026-10-26',
        tag: '经营动态',
        title: '三季报出炉 · 直销与系列酒稳健放量',
        summary: '赤水河畔基酒产能按计划扩建，合同负债保持高位，现金流依然充沛。',
      },
    ],
    // 实体产出：4.68 万吨茅台酒 ≈ 46,800 * 2124 瓶 (500ml 53度)
    physical: {
      unitName: '瓶飞天茅台',
      shortUnit: '瓶',
      totalOutput: 46_800 * 2124,
      secondaryText: (val) => `约合 ${(val / 6).toFixed(1)} 整箱（6瓶/箱）`,
      warehouseTitle: '茅台酒窖 · 飞天陈列架',
      warehouseDesc: '每一瓶都按你的真实持股比例，由赤水河畔 3.5 万名员工共同酿造。',
      type: 'wine-moutai',
    },
    isometric: { x: 155, y: 125, plotLabel: '名酒酿造区' },
    atlas: { province: '贵州', city: '茅台镇', x: 174, y: 222 },
    pokeLines: [
      (c) => `赤水河飘香啦～今年帮你酿了约 ${Math.round(c.physicalVal)} 瓶飞天！`,
      (c) => `公司每赚 1 个亿，就有 ¥${c.per100M.toFixed(1)} 归你口袋～`,
      () => `别理门外喊价的市场先生，老酒越放越香！`,
    ],
    admission: '连续 20+ 年现金分红 · 自由现金流覆盖 > 1.2x · 实施回购注销',
  },

  wuliangye: {
    id: 'wuliangye',
    code: '000858.SZ',
    name: '五粮液',
    alias: '宜宾浓香酒厂',
    sector: '浓香白酒',
    color: '#B83B28',
    accent: '#E2B45C',
    defaultShares: 5000,
    stepShares: 500,
    totalShares: 3_881_608_005,
    revenue: 40_529_000_000,        // 405.29 亿
    netProfit: 8_954_000_000,       // 89.54 亿
    totalDividend: 20_014_000_000,  // 200.14 亿 (履约 200 亿承诺)
    employees: 25_216,
    dividendNote: '2025 年行业深度调整净利润下滑，公司动用留存现金履约“不低于 200 亿分红”承诺，建议持续关注动销与现金流恢复。',
    dividendWarning: true,
    payoutMonths: [
      { date: '2026-07-10', month: '7月', label: '年度期末派息', ratio: 0.5 },
      { date: '2026-12-05', month: '12月', label: '中期现金派息', ratio: 0.5 },
    ],
    events: [
      {
        id: 'wly-ev-1',
        date: '2026-08-29',
        tag: '分红承诺',
        title: '重申年度分红规划 · 坚守股东现金回报',
        summary: '管理层明确持续优化渠道库存与控量稳价，坚持高比例现金分红回馈长期持有者。',
      },
    ],
    // 主品牌五粮液 19,455 吨 * 2120 瓶；系列酒 93,505 吨 * 2120 瓶
    physical: {
      unitName: '瓶主品牌五粮液',
      shortUnit: '瓶',
      totalOutput: 19_455 * 2120,
      extraOutput: 93_505 * 2120,
      secondaryText: (_val, ratio) => `另产约 ${Math.round(93_505 * 2120 * ratio)} 瓶五粮春/尖庄等系列酒`,
      warehouseTitle: '宜宾酒库 · 普五珍藏架',
      warehouseDesc: '明代老窖池发酵出品，主品牌与系列酒共同构成你的浓香库存。',
      type: 'wine-wly',
    },
    isometric: { x: 355, y: 115, plotLabel: '浓香老窖区' },
    atlas: { province: '四川', city: '宜宾', x: 146, y: 178 },
    pokeLines: [
      (c) => `三江口老窖正在发酵，今年归你约 ${Math.round(c.physicalVal)} 瓶普五！`,
      (c) => `今年稳稳上缴 ${Math.round(c.dividend).toLocaleString()} 元现金分红～`,
      () => `明代古窖池日夜不停工，稳稳当当攒股收息！`,
    ],
    admission: '连续 20+ 年现金分红 · 2024-2026 明确 200 亿保底分红承诺',
  },

  cmb: {
    id: 'cmb',
    code: '600036.SH',
    name: '招商银行',
    alias: '精品私人银行',
    sector: '零售金融',
    color: '#9A2B3A',
    accent: '#D8B168',
    defaultShares: 15000,
    stepShares: 1000,
    totalShares: 25_219_845_601,
    revenue: 337_532_000_000,       // 3375.32 亿
    netProfit: 150_181_000_000,     // 1501.81 亿
    totalDividend: 50_843_000_000,  // 508.43 亿 (每股 2.016 元)
    employees: 121_600,
    dividendNote: '现金分红率稳居 35% 以上，不良率仅 0.94%，拨备覆盖率 391.8%，留存利润持续增厚净资产。',
    dividendWarning: false,
    payoutMonths: [
      { date: '2026-07-16', month: '7月', label: '年度期末派息', ratio: 0.498 },
      { date: '2026-01-16', month: '1月', label: '中期现金派息', ratio: 0.502 },
    ],
    events: [
      {
        id: 'cmb-ev-1',
        date: '2026-10-30',
        tag: '经营动态',
        title: '零售 AUM 稳步增长 · 资产质量维持行业标杆',
        summary: '不良贷款率保持低位，拨备覆盖率充足，财富管理与活期存款护城河继续巩固。',
      },
    ],
    // 客户存款 9.836 万亿，贷款 7.258 万亿
    physical: {
      unitName: '万元贷款规模',
      shortUnit: '万贷',
      totalOutput: 725_805_800, // 万元
      depositsTotal: 983_613_000, // 万元
      secondaryText: (_val, ratio) => `同时为你吸收了约 ${Math.round(983_613_000 * ratio).toLocaleString()} 万元优质客户存款`,
      warehouseTitle: '招行私人金库 · 存贷资金流',
      warehouseDesc: '你的微型银行正在全球吸储放贷，将净息差与财富管理费源源不断转化为分红。',
      type: 'bank',
    },
    isometric: { x: 255, y: 200, plotLabel: '金融总部区' },
    atlas: { province: '广东', city: '深圳湾', x: 254, y: 256 },
    pokeLines: [
      (c) => `日进斗金！今年为你放出约 ${Math.round(c.physicalVal).toLocaleString()} 万优质贷款～`,
      (c) => `全行 12 万员工，今年为你全力开工 ${c.exclusiveSeconds.toFixed(1)} 秒！`,
      () => `深圳湾的微型金库运转顺畅，坐等下一次派息！`,
    ],
    admission: '连续 20+ 年稳定分红 · 分红率 ≥ 35% · 零售金融护城河',
  },

  midea: {
    id: 'midea',
    code: '000333.SZ',
    name: '美的集团',
    alias: '家电科技工厂',
    sector: '智能制造',
    color: '#1E5B70',
    accent: '#68B4C9',
    defaultShares: 3000,
    stepShares: 500,
    totalShares: 7_597_145_346,
    revenue: 458_502_000_000,       // 4585.02 亿
    netProfit: 43_945_000_000,      // 439.45 亿
    totalDividend: 32_668_000_000,  // 约 326.68 亿 (每股 4.30 元)
    employees: 198_570,
    dividendNote: '全球家电与压缩机龙头，营收净利双位数增长，分红率超 70% 且持续回购注销。',
    dividendWarning: false,
    payoutMonths: [
      { date: '2026-05-22', month: '5月', label: '年度期末派息', ratio: 0.884 },
      { date: '2026-10-18', month: '10月', label: '中期现金派息', ratio: 0.116 },
    ],
    buyback: {
      date: '2026-11-12',
      cancelPct: 0.9,
      totalAmount: 5_000_000_000,
      label: '年度回购注销',
    },
    events: [
      {
        id: 'midea-ev-1',
        date: '2026-09-05',
        tag: '全球化进展',
        title: '海外 OBM 自主品牌与工业技术双线提速',
        summary: '顺德灯塔工厂自动化效率再创新高，海外市场自有品牌占比持续提升。',
      },
    ],
    // 全球空调销量 7,183 万台
    physical: {
      unitName: '台美的空调',
      shortUnit: '台',
      totalOutput: 71_830_000,
      secondaryText: () => '另含冰箱、洗衣机、美芝压缩机及库卡工业机器人业务',
      warehouseTitle: '顺德智能仓库 · 空调出货区',
      warehouseDesc: '全球销量第一的空调产线，正把一台台成品送往千家万户并回笼现金。',
      type: 'appliance',
    },
    isometric: { x: 455, y: 205, plotLabel: '智能制造区' },
    atlas: { province: '广东', city: '顺德', x: 212, y: 248 },
    pokeLines: [
      (c) => `顺德灯塔工厂嗡嗡转～今年帮你卖出约 ${Math.round(c.physicalVal)} 台空调！`,
      (c) => `除了分红，今年还帮你注销回购，持股比例悄悄长大！`,
      () => `清风徐来，实业制造的自由现金流就是踏实！`,
    ],
    admission: '连续 10+ 年高比例分红 · 持续大额回购注销 · FCF 充沛',
  },

  // 现金牛名录候选标的：可在「总部 → 公司名录」一键加入展柜
  cypc: {
    id: 'cypc',
    code: '600900.SH',
    name: '长江电力',
    alias: '三峡梯级水电站',
    sector: '水力发电',
    color: '#0F766E',
    accent: '#5EEAD4',
    defaultShares: 0,
    demoAddShares: 10000,
    stepShares: 1000,
    totalShares: 24_468_217_716,
    revenue: 86_500_000_000,
    netProfit: 34_200_000_000,
    totalDividend: 24_000_000_000,
    employees: 4_850,
    dividendNote: '六库联调世界级水电印钞机，公司章程写明分红率不低于 70%。',
    dividendWarning: false,
    payoutMonths: [
      { date: '2026-07-20', month: '7月', label: '年度期末派息', ratio: 0.78 },
      { date: '2026-01-22', month: '1月', label: '中期现金派息', ratio: 0.22 },
    ],
    events: [
      {
        id: 'cypc-ev-1',
        date: '2026-10-12',
        tag: '经营动态',
        title: '汛期六库联调增发绿电 · 发电量稳步提升',
        summary: '长江流域来水改善，梯级电站联合调度释放显著节水增发效益。',
      },
    ],
    // 年发电量约 2,950 亿度
    physical: {
      unitName: '度清洁水电',
      shortUnit: '度',
      totalOutput: 295_000_000_000,
      secondaryText: (val) => `足够约 ${Math.max(1, Math.round(val / 3000))} 户家庭使用一整年`,
      warehouseTitle: '三峡梯级电站 · 涡轮发电机组',
      warehouseDesc: '江水昼夜奔流不息，只要长江不断流，你的水电机组就在源源不断产生自由现金流。',
      type: 'hydro',
    },
    isometric: { x: 355, y: 280, plotLabel: '清洁能源区' },
    atlas: { province: '湖北', city: '宜昌三峡', x: 222, y: 174 },
    pokeLines: [
      (c) => `江水奔流不息～今年帮你发了 ${Math.round(c.physicalVal).toLocaleString()} 度绿电！`,
      () => `只要长江不断流，三峡水轮机就在替你印现金！`,
      (c) => `章程写明分红 ≥ 70%，今年预计落袋 ¥${Math.round(c.dividend).toLocaleString()}～`,
    ],
    admission: '章程承诺分红率 ≥ 70% · 永续类公用事业现金流',
  },

  shenhua: {
    id: 'shenhua',
    code: '601088.SH',
    name: '中国神华',
    alias: '一体化能源矿山',
    sector: '能源矿山',
    color: '#334155',
    accent: '#F59E0B',
    defaultShares: 0,
    demoAddShares: 5000,
    stepShares: 500,
    totalShares: 19_868_519_955,
    revenue: 338_000_000_000,
    netProfit: 58_600_000_000,
    totalDividend: 44_900_000_000,
    employees: 83_000,
    dividendNote: '煤电路港航一体化闭环，常年分红率超 75%，自由现金流极其充沛。',
    dividendWarning: false,
    payoutMonths: [
      { date: '2026-07-08', month: '7月', label: '年度期末派息', ratio: 1.0 },
    ],
    events: [
      {
        id: 'shenhua-ev-1',
        date: '2026-09-18',
        tag: '经营动态',
        title: '自有铁路运量稳健 · 一体化模式平滑周期波动',
        summary: '长协煤占比高叠加自有运煤专线，经营现金流在行业波动中保持强劲韧性。',
      },
    ],
    // 年产商品煤约 3.27 亿吨
    physical: {
      unitName: '吨优质商品煤',
      shortUnit: '吨',
      totalOutput: 327_000_000,
      secondaryText: (val) => `另由自有铁路专线运送，折合约 ${Math.max(1, Math.round(val / 60))} 节火车车皮`,
      warehouseTitle: '鄂尔多斯矿区 · 运煤专线编组',
      warehouseDesc: '矿山开采、自有铁路运输、港口装船到电厂发电全链路闭环，稳稳印钞。',
      type: 'energy',
    },
    isometric: { x: 155, y: 275, plotLabel: '能源基建区' },
    atlas: { province: '内蒙古', city: '鄂尔多斯', x: 196, y: 118 },
    pokeLines: [
      (c) => `自有运煤专列发车啦！今年归你约 ${Math.round(c.physicalVal).toLocaleString()} 吨好煤～`,
      () => `煤电路港航一条龙闭环，周期再怎么晃也稳得住！`,
      (c) => `高分红硬通货，今年预计打进你口袋 ¥${Math.round(c.dividend).toLocaleString()}！`,
    ],
    admission: '连续高分红（分红率 > 70%）· 煤电路港一体化护城河',
  },

  tencent: {
    id: 'tencent',
    code: '00700.HK',
    name: '腾讯控股',
    alias: '数字生态与云总部',
    sector: '数字科技',
    color: '#1D4ED8',
    accent: '#38BDF8',
    defaultShares: 0,
    demoAddShares: 500,
    stepShares: 100,
    totalShares: 9_220_000_000,
    revenue: 660_000_000_000,
    netProfit: 194_000_000_000,
    totalDividend: 38_000_000_000,
    employees: 105_000,
    dividendNote: '除现金分红外，全年另实施约千亿级回购注销，用「分红 + 注销」持续增厚你的持股比例。',
    dividendWarning: false,
    payoutMonths: [
      { date: '2026-06-05', month: '6月', label: '年度现金派息', ratio: 1.0 },
    ],
    buyback: {
      date: '2026-11-28',
      cancelPct: 3.1,
      totalAmount: 95_000_000_000,
      label: '千亿级股份回购注销',
    },
    events: [
      {
        id: 'tencent-ev-1',
        date: '2026-11-15',
        tag: '经营动态',
        title: '视频号与 AI 广告效率提升 · 毛利率持续走高',
        summary: '高质量收入结构叠加千亿级注销式回购，每股自由现金流稳步抬升。',
      },
    ],
    // 微信及 WeChat 合并月活约 13.8 亿
    physical: {
      unitName: '位微信日常用户',
      shortUnit: '位用户',
      totalOutput: 1_380_000_000,
      secondaryText: () => '另含云端算力集群与数字内容生态，并持续大额回购注销',
      warehouseTitle: '深圳滨海云中心 · 数字连接节点',
      warehouseDesc: '你的数字生态每天为亿万用户提供沟通、支付与云服务，并把自由现金流通过分红与回购还给你。',
      type: 'tech-cloud',
    },
    isometric: { x: 255, y: 280, plotLabel: '数字科技区' },
    atlas: { province: '广东', city: '深圳滨海', x: 286, y: 198 },
    pokeLines: [
      (c) => `云端算力全开！每天替你连接 ${Math.round(c.physicalVal).toLocaleString()} 位活跃用户～`,
      () => `千亿级回购注销进行中，躺着不动你的持股比例也在长大！`,
      (c) => `每赚 1 亿归你 ¥${c.per100M.toFixed(1)}，数字基建真省心～`,
    ],
    admission: '现金分红 + 千亿级回购注销 · 超级国民级数字基建',
  },

  yili: {
    id: 'yili',
    code: '600887.SH',
    name: '伊利股份',
    alias: '呼伦贝尔大牧场',
    sector: '乳业牧场',
    color: '#15803D',
    accent: '#86EFAC',
    defaultShares: 0,
    demoAddShares: 3000,
    stepShares: 500,
    totalShares: 6_366_000_000,
    revenue: 115_800_000_000,
    netProfit: 10_800_000_000,
    totalDividend: 7_760_000_000,
    employees: 62_000,
    dividendNote: '亚洲乳业龙头，分红率常年保持 70% 以上，名副其实的「真·现金牛牧场」。',
    dividendWarning: false,
    payoutMonths: [
      { date: '2026-06-15', month: '6月', label: '年度现金派息', ratio: 1.0 },
    ],
    events: [
      {
        id: 'yili-ev-1',
        date: '2026-08-26',
        tag: '经营动态',
        title: '液态奶与冷饮基本盘稳固 · 自由现金流充沛',
        summary: '原奶成本温和回落改善毛利，公司继续保持 70% 以上高分红回报节奏。',
      },
    ],
    // 折合年产约 35 亿箱纯牛奶/乳制品（每箱 12 盒）
    physical: {
      unitName: '箱草原纯牛奶',
      shortUnit: '箱',
      totalOutput: 3_500_000_000,
      secondaryText: (val) => `约合 ${Math.round(val * 12).toLocaleString()} 盒 250ml 纯牛奶，全家喝不完`,
      warehouseTitle: '呼伦贝尔牧场 · 鲜奶冷链仓',
      warehouseDesc: '辽阔草原上的奶牛每天都在为你产奶，从牧场直达千家万户餐桌。',
      type: 'dairy',
    },
    isometric: { x: 455, y: 280, plotLabel: '草原牧场区' },
    atlas: { province: '内蒙古', city: '呼伦贝尔', x: 266, y: 66 },
    pokeLines: [
      (c) => `草原风吹草低～今年帮你产了约 ${Math.round(c.physicalVal).toLocaleString()} 箱纯牛奶！`,
      () => `真·现金牛牧场报到，70%+ 分红率稳稳产奶！`,
      (c) => `每天都有奶牛为你开工，今年预计落袋 ¥${Math.round(c.dividend).toLocaleString()}～`,
    ],
    admission: '连续多年高比例现金分红（分红率 > 70%）· 日常刚需消费现金流',
  },
};

export const SECONDS_PER_YEAR = 365 * 24 * 3600;
