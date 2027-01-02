import type { CompanyId, CompanyProfile, PhysicalType } from './types';

export const SECONDS_PER_YEAR = 365 * 24 * 3600;

export const COMPANIES: Record<CompanyId, CompanyProfile> = {
  moutai: {
    id: 'moutai',
    code: '600519.SH',
    name: '贵州茅台',
    alias: '茅台镇名酒厂',
    sector: '高端白酒',
    stepShares: 100,
    totalShares: 1_252_270_215,
    revenue: 172_054_000_000,
    grossMargin: 0.919,
    netProfit: 82_320_000_000,
    freeCashFlow: 78_500_000_000,
    totalDividend: 65_033_000_000,
    dividendNote: '分红率约 79%，自由现金流充沛，连续稳定高额派息。',
    dividendWarning: false,
    physical: {
      unitName: '瓶飞天茅台',
      shortUnit: '瓶',
      totalOutput: 46_800 * 2124,
      type: 'wine-moutai',
    },
  },

  wuliangye: {
    id: 'wuliangye',
    code: '000858.SZ',
    name: '五粮液',
    alias: '宜宾浓香酒厂',
    sector: '浓香白酒',
    stepShares: 500,
    totalShares: 3_881_608_005,
    revenue: 40_529_000_000,
    grossMargin: 0.768,
    netProfit: 8_954_000_000,
    freeCashFlow: 14_200_000_000,
    totalDividend: 20_014_000_000,
    dividendNote: '2025 年行业深度调整净利润下滑，公司动用留存现金履约“不低于 200 亿分红”承诺，建议持续关注动销与现金流恢复。',
    dividendWarning: true,
    physical: {
      unitName: '瓶主品牌五粮液',
      shortUnit: '瓶',
      totalOutput: 19_455 * 2120,
      type: 'wine-wly',
    },
  },

  cmb: {
    id: 'cmb',
    code: '600036.SH',
    name: '招商银行',
    alias: '精品私人银行',
    sector: '零售金融',
    stepShares: 1000,
    totalShares: 25_219_845_601,
    revenue: 337_532_000_000,
    grossMargin: 0.625,
    netProfit: 150_181_000_000,
    freeCashFlow: 118_000_000_000,
    totalDividend: 50_843_000_000,
    dividendNote: '现金分红率稳居 35% 以上，不良率仅 0.94%，拨备覆盖率 391.8%，留存利润持续增厚净资产。',
    dividendWarning: false,
    physical: {
      unitName: '万元贷款规模',
      shortUnit: '万贷',
      totalOutput: 725_805_800,
      depositsTotal: 983_613_000,
      type: 'bank',
    },
  },

  midea: {
    id: 'midea',
    code: '000333.SZ',
    name: '美的集团',
    alias: '家电科技工厂',
    sector: '智能制造',
    stepShares: 500,
    totalShares: 7_597_145_346,
    revenue: 458_502_000_000,
    grossMargin: 0.264,
    netProfit: 43_945_000_000,
    freeCashFlow: 48_200_000_000,
    totalDividend: 32_668_000_000,
    dividendNote: '全球家电与压缩机龙头，营收净利双位数增长，分红率超 70% 且持续回购注销。',
    dividendWarning: false,
    physical: {
      unitName: '台美的空调',
      shortUnit: '台',
      totalOutput: 71_830_000,
      type: 'appliance',
    },
  },

  cypc: {
    id: 'cypc',
    code: '600900.SH',
    name: '长江电力',
    alias: '三峡梯级水电站',
    sector: '水力发电',
    stepShares: 1000,
    totalShares: 24_468_217_716,
    revenue: 86_500_000_000,
    grossMargin: 0.585,
    netProfit: 34_200_000_000,
    freeCashFlow: 42_500_000_000,
    totalDividend: 24_000_000_000,
    dividendNote: '六库联调世界级水电印钞机，公司章程写明分红率不低于 70%。',
    dividendWarning: false,
    physical: {
      unitName: '度清洁水电',
      shortUnit: '度',
      totalOutput: 295_000_000_000,
      type: 'hydro',
    },
  },

  shenhua: {
    id: 'shenhua',
    code: '601088.SH',
    name: '中国神华',
    alias: '一体化能源矿山',
    sector: '能源矿山',
    stepShares: 500,
    totalShares: 19_868_519_955,
    revenue: 338_000_000_000,
    grossMargin: 0.348,
    netProfit: 58_600_000_000,
    freeCashFlow: 64_000_000_000,
    totalDividend: 44_900_000_000,
    dividendNote: '煤电路港航一体化闭环，常年分红率超 75%，自由现金流极其充沛。',
    dividendWarning: false,
    physical: {
      unitName: '吨优质商品煤',
      shortUnit: '吨',
      totalOutput: 327_000_000,
      type: 'energy',
    },
  },

  yili: {
    id: 'yili',
    code: '600887.SH',
    name: '伊利股份',
    alias: '呼伦贝尔大牧场',
    sector: '乳业牧场',
    stepShares: 500,
    totalShares: 6_366_000_000,
    revenue: 115_800_000_000,
    grossMargin: 0.338,
    netProfit: 10_800_000_000,
    freeCashFlow: 11_400_000_000,
    totalDividend: 7_760_000_000,
    dividendNote: '亚洲乳业龙头，分红率常年保持 70% 以上，名副其实的「真·现金牛牧场」。',
    dividendWarning: false,
    physical: {
      unitName: '箱草原纯牛奶',
      shortUnit: '箱',
      totalOutput: 3_500_000_000,
      type: 'dairy',
    },
  },
};

interface DynamicBackendHint {
  code?: string;
  name?: string;
  alias?: string;
  sector?: number;
  sectorName?: string;
  subSectorName?: string;
  totalShares?: number;
  admissionNote?: string;
  physicalJson?: {
    unitName?: string;
    shortUnit?: string;
    totalOutput?: number;
    depositsTotal?: number;
    verb?: string;
    product?: string;
  };
}

const SECTOR_PHYSICAL_TYPE: Record<number, PhysicalType> = {
  1: 'energy',     // 能源
  2: 'generic',    // 消费
  3: 'bank',       // 金融
  4: 'appliance',  // 工业
  5: 'tech-cloud', // 科技/通信
  6: 'generic',    // 医药
  7: 'hydro',      // 公用/水电
  8: 'generic',    // 交运
  9: 'energy',     // 材料
};

export interface CompanyHealthBrief {
  text: string;
  watch: boolean;
}

const COMPANY_HEALTH_BRIEFS: Record<string, CompanyHealthBrief> = {
  moutai: { text: '现金流充沛 · 持续回购', watch: false },
  cmb: { text: '分红稳健 · 拨备厚实', watch: false },
  midea: { text: '高分红 · 持续注销回购', watch: false },
  wuliangye: { text: '履约分红 · 跟踪动销', watch: true },
  cypc: { text: '永续水电 · 现金稳健', watch: false },
  yili: { text: '刚需乳业 · 高比例分红', watch: false },
  abc: { text: '县域护城河 · 派息稳定', watch: false },
  pingan: { text: '综合金融 · 分红稳步增', watch: false },
  shenhua: { text: '煤电一体 · 现金流充沛', watch: false },
  cnooc: { text: '低桶油成本 · 高息厚实', watch: false },
  petrochina: { text: '油气大动脉 · 现金强劲', watch: false },
  gree: { text: '现金储备厚 · 回购分红', watch: false },
  haier: { text: '全球白电 · 稳步提分红', watch: false },
  fuyao: { text: '汽玻龙头 · 长期高派息', watch: false },
  cmcc: { text: '通信基建 · 高分红承诺', watch: false },
  ctcc: { text: '宽带云网 · 派息率提升', watch: false },
  focus_media: { text: '梯媒垄断 · 低开支高息', watch: false },
  yunnan_baiyao: { text: '保密配方 · 高比例分红', watch: false },
  mindray: { text: '器械平台 · 高毛利派息', watch: false },
  zijin: { text: '金铜扩产 · 分红创新高', watch: false },
  wanhua: { text: '化工壁垒 · 稳健回报', watch: false },
};

/**
 * 为首页积木卡生成极简一句话经营现状短评（不堆砌数字、杜绝截断）
 */
export function getCompanyHealthBrief(
  id: CompanyId,
  opts?: { healthStatus?: 'healthy' | 'watch'; dividendWarning?: boolean }
): CompanyHealthBrief {
  const preset = COMPANY_HEALTH_BRIEFS[id];
  const watch =
    opts?.healthStatus !== undefined
      ? opts.healthStatus === 'watch'
      : opts?.dividendWarning !== undefined
        ? opts.dividendWarning
        : Boolean(preset?.watch);
  if (preset) {
    return { text: preset.text, watch };
  }
  return {
    text: watch ? '跟踪经营 · 关注现金流' : '经营稳健 · 现金分红',
    watch,
  };
}

/**
 * 解除前端硬编码：有定制配置走 COMPANIES，其余所有后端 A 股现金牛自动按行业生成完整视图模型。
 */
export function getCompanyVisualProfile(id: CompanyId, hint?: DynamicBackendHint): CompanyProfile {
  if (id in COMPANIES) {
    return COMPANIES[id];
  }
  const physicalType = SECTOR_PHYSICAL_TYPE[hint?.sector || 0] || 'generic';
  const name = hint?.name || id;
  const alias = hint?.alias || `${name}实业基地`;
  const sectorLabel = hint?.subSectorName || hint?.sectorName || '严选实业';
  const pj = hint?.physicalJson;

  return {
    id,
    code: hint?.code || id,
    name,
    alias,
    sector: sectorLabel,
    stepShares: 100,
    totalShares: hint?.totalShares || 1_000_000_000,
    revenue: 0,
    grossMargin: 0,
    netProfit: 0,
    freeCashFlow: 0,
    totalDividend: 0,
    dividendNote: hint?.admissionNote || '严选 A 股现金牛 · 公开财报 TTM 穿透计算',
    dividendWarning: false,
    physical: {
      unitName: pj?.unitName || '份年度实业产出',
      shortUnit: pj?.shortUnit || '份',
      totalOutput: pj?.totalOutput || 10_000_000,
      depositsTotal: pj?.depositsTotal,
      verb: pj?.verb,
      product: pj?.product,
      type: physicalType,
    },
  };
}
