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
      { month: '6月', label: '年度期末派息', ratio: 0.539 },
      { month: '12月', label: '中期现金派息', ratio: 0.461 },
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
      { month: '7月', label: '年度期末派息', ratio: 0.5 },
      { month: '12月', label: '中期现金派息', ratio: 0.5 },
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
      { month: '7月', label: '年度期末派息', ratio: 0.498 },
      { month: '1月', label: '中期现金派息', ratio: 0.502 },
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
      { month: '5月', label: '年度期末派息', ratio: 0.884 },
      { month: '10月', label: '中期现金派息', ratio: 0.116 },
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
    admission: '连续 10+ 年高比例分红 · 持续大额回购注销 · FCF 充沛',
  },

  // 额外严选扩建标的：供体验“扩建卡槽 + 动态流水线”
  fuyao: {
    id: 'fuyao',
    code: '600660.SH',
    name: '福耀玻璃',
    alias: '汽车玻璃自动化车间',
    sector: '精密制造',
    color: '#2B6CB0',
    accent: '#7CC4FA',
    defaultShares: 0,
    demoAddShares: 4000,
    stepShares: 500,
    totalShares: 2_609_743_532,
    revenue: 44_200_000_000,
    netProfit: 8_500_000_000,
    totalDividend: 5_220_000_000,
    employees: 37_000,
    dividendNote: '全球汽车玻璃绝对龙头，高毛利高分红，现金流极其稳健。',
    dividendWarning: false,
    payoutMonths: [
      { month: '6月', label: '年度期末派息', ratio: 1.0 },
    ],
    // 年产汽车玻璃约 1.55 亿平方米（每辆车约 4.2 平米 ≈ 3700 万辆份）
    physical: {
      unitName: '套汽车玻璃',
      shortUnit: '套',
      totalOutput: 37_000_000,
      secondaryText: (val) => `折合精密汽车玻璃约 ${(val * 4.2).toFixed(0)} 平方米`,
      warehouseTitle: '福清自动化车间 · 浮法玻璃流水线',
      warehouseDesc: '24 小时运转的精密流水线，为全球每三辆新车中的一辆装上你的玻璃。',
      type: 'glass-line',
    },
    isometric: { x: 155, y: 275, plotLabel: '精密产线区' },
    admission: '连续 15+ 年稳定高分红 · 全球市占率超 34% · 现金牛典范',
  },

  cypc: {
    id: 'cypc',
    code: '600900.SH',
    name: '长江电力',
    alias: '巨型水力发电站',
    sector: '公用事业',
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
    dividendNote: '六库联调世界级水电印钞机，章程承诺分红率不低于 70%。',
    dividendWarning: false,
    payoutMonths: [
      { month: '7月', label: '年度期末派息', ratio: 0.78 },
      { month: '1月', label: '中期现金派息', ratio: 0.22 },
    ],
    // 年发电量约 2,950 亿度
    physical: {
      unitName: '度清洁水电',
      shortUnit: '度',
      totalOutput: 295_000_000_000,
      secondaryText: (val) => `足够约 ${Math.max(1, Math.round(val / 3000))} 户中国家庭使用一整年`,
      warehouseTitle: '三峡梯级电站 · 涡轮发电机组',
      warehouseDesc: '江水昼夜奔流不息，只要长江不断流，你的涡轮机就在源源不断产生自由现金流。',
      type: 'hydro',
    },
    isometric: { x: 355, y: 280, plotLabel: '清洁能源区' },
    admission: '公司章程写明分红率 ≥ 70% · 永续类公用事业现金流',
  },
};

export const SECONDS_PER_YEAR = 365 * 24 * 3600;
