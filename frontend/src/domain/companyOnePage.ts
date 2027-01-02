import type { CompanyId } from './types';

export interface RevenueMixItem {
  name: string;   // 产品/业务简称（如 茅台酒、空调、净利息）
  pct: number;    // 百分比 0-100，保留 1 位小数，合计 100.0
}

export interface AnnualFinancialRow {
  year: number;          // 2021 | 2022 | 2023 | 2024 | 2025
  revenueYi: number;     // 营业收入（亿元，保留 1 位小数）
  netProfitYi: number;   // 归母净利润（亿元，保留 1 位小数）
  fcfYi: number | null;  // 自由现金流（亿元，保留 1 位小数；金融股 cmb/abc/pingan 置 null）
  returnYi: number;      // 当年分红+回购（亿元，保留 1 位小数）
}

export interface CompanyOnePageRecord {
  companyId: CompanyId;
  allTimeReturnYi: number;     // 上市以来累计分红+回购（亿元）
  allTimeBuybackYi: number;    // 上市以来累计回购（亿元）
  allTimeFinancingYi: number;  // 上市以来累计股权融资（亿元）
  returnToFinancing: number;   // 回报/融资倍数（保留 1 位小数）
  mixYear: number;             // 主营构成年份（2025 或最新完整年报 2024）
  revenueMix: RevenueMixItem[]; // 2–3 项（前 2 项 + 「其他」兜底，pct 之和精确 100.0）
  isFinancial: boolean;        // cmb / abc / pingan 为 true
  fiveYear: AnnualFinancialRow[]; // 严格按 [2021, 2022, 2023, 2024, 2025] 升序 5 条
}

/**
 * 严选 21 家核心 A 股 OnePage 客观财报底表（东方财富公开年报 & F10 真实数据）
 * - 上市以来回馈/回购/融资：东方财富 F10 历史分红实施 + 回购 + 股权融资核验底表
 * - 主营构成：2025 年报（中国电信 2025 年报仅披露单一「电信服务」，采用 2025 中报细项；
 *   中石油/福耀/紫金/万华含分部间内部抵销，按抵销前正项归一化）
 * - 2021–2025 五年财报：RPT_DMSK_FN_INCOME / RPT_DMSK_FN_CASHFLOW / RPT_SHAREBONUS_DET / RPTA_WEB_GETHGLIST_NEW
 */
export const COMPANY_ONEPAGE_DATA: Record<CompanyId, CompanyOnePageRecord> = {
  moutai: {
    companyId: 'moutai',
    allTimeReturnYi: 3901.6,
    allTimeBuybackYi: 90.0,
    allTimeFinancingYi: 22.4,
    returnToFinancing: 174.2,
    mixYear: 2025,
    revenueMix: [{ name: '茅台酒', pct: 86.8 }, { name: '系列酒', pct: 13.2 }],
    isFinancial: false,
    fiveYear: [
      { year: 2021, revenueYi: 1094.6, netProfitYi: 524.6, fcfYi: 606.2, returnYi: 272.3 },
      { year: 2022, revenueYi: 1275.5, netProfitYi: 627.2, fcfYi: 313.9, returnYi: 325.5 },
      { year: 2023, revenueYi: 1505.6, netProfitYi: 747.3, fcfYi: 639.7, returnYi: 387.9 },
      { year: 2024, revenueYi: 1741.4, netProfitYi: 862.3, fcfYi: 877.8, returnYi: 707.6 },
      { year: 2025, revenueYi: 1720.5, netProfitYi: 823.2, fcfYi: 583.9, returnYi: 680.3 },
    ],
  },
  wuliangye: {
    companyId: 'wuliangye',
    allTimeReturnYi: 1383.6,
    allTimeBuybackYi: 19.0,
    allTimeFinancingYi: 37.8,
    returnToFinancing: 36.6,
    mixYear: 2025,
    revenueMix: [{ name: '酒类产品', pct: 91.6 }, { name: '非酒类', pct: 8.4 }],
    isFinancial: false,
    fiveYear: [
      { year: 2021, revenueYi: 662.1, netProfitYi: 233.8, fcfYi: 252.4, returnYi: 117.3 },
      { year: 2022, revenueYi: 739.7, netProfitYi: 266.9, fcfYi: 226.5, returnYi: 146.8 },
      { year: 2023, revenueYi: 832.7, netProfitYi: 302.1, fcfYi: 387.9, returnYi: 181.3 },
      { year: 2024, revenueYi: 891.8, netProfitYi: 318.5, fcfYi: 312.7, returnYi: 223.0 },
      { year: 2025, revenueYi: 405.3, netProfitYi: 89.5, fcfYi: 277.4, returnYi: 200.2 },
    ],
  },
  yili: {
    companyId: 'yili',
    allTimeReturnYi: 789.5,
    allTimeBuybackYi: 90.0,
    allTimeFinancingYi: 183.9,
    returnToFinancing: 4.3,
    mixYear: 2025,
    revenueMix: [{ name: '液体乳', pct: 60.9 }, { name: '奶粉及奶制品', pct: 28.3 }, { name: '其他', pct: 10.8 }],
    isFinancial: false,
    fiveYear: [
      { year: 2021, revenueYi: 1106.0, netProfitYi: 87.0, fcfYi: 88.4, returnYi: 61.4 },
      { year: 2022, revenueYi: 1231.7, netProfitYi: 94.3, fcfYi: 67.7, returnYi: 76.2 },
      { year: 2023, revenueYi: 1261.8, netProfitYi: 104.3, fcfYi: 113.3, returnYi: 76.4 },
      { year: 2024, revenueYi: 1157.8, netProfitYi: 84.5, fcfYi: 177.6, returnYi: 87.2 },
      { year: 2025, revenueYi: 1159.3, netProfitYi: 115.7, fcfYi: 113.1, returnYi: 87.3 },
    ],
  },
  cmb: {
    companyId: 'cmb',
    allTimeReturnYi: 4786.3,
    allTimeBuybackYi: 0.0,
    allTimeFinancingYi: 562.4,
    returnToFinancing: 8.5,
    mixYear: 2025,
    revenueMix: [{ name: '零售金融', pct: 56.6 }, { name: '批发金融', pct: 40.9 }, { name: '其他', pct: 2.5 }],
    isFinancial: true,
    fiveYear: [
      { year: 2021, revenueYi: 3312.5, netProfitYi: 1199.2, fcfYi: null, returnYi: 383.9 },
      { year: 2022, revenueYi: 3447.8, netProfitYi: 1380.1, fcfYi: null, returnYi: 438.3 },
      { year: 2023, revenueYi: 3391.2, netProfitYi: 1466.0, fcfYi: null, returnYi: 497.3 },
      { year: 2024, revenueYi: 3374.9, netProfitYi: 1483.9, fcfYi: null, returnYi: 504.4 },
      { year: 2025, revenueYi: 3375.3, netProfitYi: 1501.8, fcfYi: null, returnYi: 508.4 },
    ],
  },
  abc: {
    companyId: 'abc',
    allTimeReturnYi: 10326.2,
    allTimeBuybackYi: 0.0,
    allTimeFinancingYi: 3284.5,
    returnToFinancing: 3.1,
    mixYear: 2025,
    revenueMix: [{ name: '个人银行', pct: 52.8 }, { name: '公司银行', pct: 36.3 }, { name: '其他', pct: 10.9 }],
    isFinancial: true,
    fiveYear: [
      { year: 2021, revenueYi: 7199.1, netProfitYi: 2411.8, fcfYi: null, returnYi: 723.8 },
      { year: 2022, revenueYi: 6946.5, netProfitYi: 2592.3, fcfYi: null, returnYi: 777.7 },
      { year: 2023, revenueYi: 6948.3, netProfitYi: 2693.6, fcfYi: null, returnYi: 808.1 },
      { year: 2024, revenueYi: 7105.6, netProfitYi: 2820.8, fcfYi: null, returnYi: 846.6 },
      { year: 2025, revenueYi: 7253.1, netProfitYi: 2910.4, fcfYi: null, returnYi: 873.2 },
    ],
  },
  pingan: {
    companyId: 'pingan',
    allTimeReturnYi: 4503.7,
    allTimeBuybackYi: 109.9,
    allTimeFinancingYi: 388.7,
    returnToFinancing: 11.6,
    mixYear: 2025,
    revenueMix: [{ name: '寿险及健康险', pct: 47.8 }, { name: '财产保险', pct: 33.6 }, { name: '其他', pct: 18.6 }],
    isFinancial: true,
    fiveYear: [
      { year: 2021, revenueYi: 11804.4, netProfitYi: 1016.2, fcfYi: null, returnYi: 485.1 },
      { year: 2022, revenueYi: 8803.5, netProfitYi: 1110.1, fcfYi: null, returnYi: 442.4 },
      { year: 2023, revenueYi: 9137.9, netProfitYi: 856.6, fcfYi: null, returnYi: 442.5 },
      { year: 2024, revenueYi: 10289.2, netProfitYi: 1266.1, fcfYi: null, returnYi: 464.4 },
      { year: 2025, revenueYi: 10505.1, netProfitYi: 1347.8, fcfYi: null, returnYi: 488.9 },
    ],
  },
  shenhua: {
    companyId: 'shenhua',
    allTimeReturnYi: 4741.4,
    allTimeBuybackYi: 0.0,
    allTimeFinancingYi: 1266.3,
    returnToFinancing: 3.7,
    mixYear: 2025,
    revenueMix: [{ name: '煤炭', pct: 60.5 }, { name: '发电', pct: 28.0 }, { name: '其他', pct: 11.5 }],
    isFinancial: false,
    fiveYear: [
      { year: 2021, revenueYi: 3356.4, netProfitYi: 500.8, fcfYi: 707.1, returnYi: 504.7 },
      { year: 2022, revenueYi: 3445.3, netProfitYi: 696.5, fcfYi: 810.5, returnYi: 506.6 },
      { year: 2023, revenueYi: 3430.7, netProfitYi: 596.9, fcfYi: 526.0, returnYi: 449.0 },
      { year: 2024, revenueYi: 3397.9, netProfitYi: 558.0, fcfYi: 533.8, returnYi: 449.0 },
      { year: 2025, revenueYi: 2949.2, netProfitYi: 528.5, fcfYi: 266.6, returnYi: 418.1 },
    ],
  },
  cnooc: {
    companyId: 'cnooc',
    allTimeReturnYi: 2694.2,
    allTimeBuybackYi: 0.0,
    allTimeFinancingYi: 280.8,
    returnToFinancing: 9.6,
    mixYear: 2025,
    revenueMix: [{ name: '油气销售', pct: 84.3 }, { name: '贸易', pct: 13.5 }, { name: '其他', pct: 2.2 }],
    isFinancial: false,
    fiveYear: [
      { year: 2021, revenueYi: 2461.1, netProfitYi: 703.2, fcfYi: 654.6, returnYi: 0.0 },
      { year: 2022, revenueYi: 4222.3, netProfitYi: 1417.0, fcfYi: 1108.2, returnYi: 611.4 },
      { year: 2023, revenueYi: 4166.1, netProfitYi: 1238.4, fcfYi: 888.7, returnYi: 543.0 },
      { year: 2024, revenueYi: 4205.1, netProfitYi: 1379.4, fcfYi: 975.3, returnYi: 609.1 },
      { year: 2025, revenueYi: 3982.2, netProfitYi: 1220.8, fcfYi: 974.9, returnYi: 544.2 },
    ],
  },
  petrochina: {
    companyId: 'petrochina',
    allTimeReturnYi: 9686.2,
    allTimeBuybackYi: 0.0,
    allTimeFinancingYi: 668.0,
    returnToFinancing: 14.5,
    mixYear: 2025,
    revenueMix: [{ name: '油品销售', pct: 47.7 }, { name: '炼化新材料', pct: 22.0 }, { name: '其他', pct: 30.3 }],
    isFinancial: false,
    fiveYear: [
      { year: 2021, revenueYi: 26143.5, netProfitYi: 921.6, fcfYi: 759.1, returnYi: 414.8 },
      { year: 2022, revenueYi: 32391.7, netProfitYi: 1487.4, fcfYi: 1500.2, returnYi: 773.4 },
      { year: 2023, revenueYi: 30128.1, netProfitYi: 1614.1, fcfYi: 1743.4, returnYi: 805.3 },
      { year: 2024, revenueYi: 29379.8, netProfitYi: 1646.8, fcfYi: 1038.8, returnYi: 860.2 },
      { year: 2025, revenueYi: 28644.7, netProfitYi: 1573.0, fcfYi: 1197.2, returnYi: 860.2 },
    ],
  },
  midea: {
    companyId: 'midea',
    allTimeReturnYi: 2242.8,
    allTimeBuybackYi: 523.0,
    allTimeFinancingYi: 449.7,
    returnToFinancing: 5.0,
    mixYear: 2025,
    revenueMix: [{ name: '智能家居', pct: 65.7 }, { name: '商工方案', pct: 26.9 }, { name: '其他', pct: 7.4 }],
    isFinancial: false,
    fiveYear: [
      { year: 2021, revenueYi: 3433.6, netProfitYi: 285.7, fcfYi: 282.7, returnYi: 255.6 },
      { year: 2022, revenueYi: 3457.1, netProfitYi: 295.5, fcfYi: 273.1, returnYi: 201.9 },
      { year: 2023, revenueYi: 3737.1, netProfitYi: 337.2, fcfYi: 515.9, returnYi: 209.3 },
      { year: 2024, revenueYi: 4090.8, netProfitYi: 385.4, fcfYi: 526.7, returnYi: 268.7 },
      { year: 2025, revenueYi: 4585.0, netProfitYi: 439.5, fcfYi: 422.0, returnYi: 457.7 },
    ],
  },
  gree: {
    companyId: 'gree',
    allTimeReturnYi: 1935.8,
    allTimeBuybackYi: 324.2,
    allTimeFinancingYi: 51.8,
    returnToFinancing: 37.4,
    mixYear: 2025,
    revenueMix: [{ name: '消费电器', pct: 78.1 }, { name: '工业及能源', pct: 10.2 }, { name: '其他', pct: 11.7 }],
    isFinancial: false,
    fiveYear: [
      { year: 2021, revenueYi: 1896.5, netProfitYi: 230.6, fcfYi: -38.3, returnYi: 321.8 },
      { year: 2022, revenueYi: 1901.5, netProfitYi: 245.1, fcfYi: 226.3, returnYi: 112.6 },
      { year: 2023, revenueYi: 2050.2, netProfitYi: 290.2, fcfYi: 509.7, returnYi: 164.0 },
      { year: 2024, revenueYi: 1900.4, netProfitYi: 321.8, fcfYi: 260.7, returnYi: 168.0 },
      { year: 2025, revenueYi: 1711.2, netProfitYi: 290.0, fcfYi: 446.7, returnYi: 168.0 },
    ],
  },
  haier: {
    companyId: 'haier',
    allTimeReturnYi: 667.0,
    allTimeBuybackYi: 93.8,
    allTimeFinancingYi: 70.8,
    returnToFinancing: 9.4,
    mixYear: 2025,
    revenueMix: [{ name: '电冰箱', pct: 27.8 }, { name: '洗衣机', pct: 21.5 }, { name: '其他', pct: 50.7 }],
    isFinancial: false,
    fiveYear: [
      { year: 2021, revenueYi: 2271.1, netProfitYi: 130.8, fcfYi: 158.6, returnYi: 65.6 },
      { year: 2022, revenueYi: 2435.8, netProfitYi: 147.1, fcfYi: 120.5, returnYi: 68.6 },
      { year: 2023, revenueYi: 2742.0, netProfitYi: 166.0, fcfYi: 159.9, returnYi: 94.4 },
      { year: 2024, revenueYi: 2860.2, netProfitYi: 187.3, fcfYi: 162.4, returnYi: 90.5 },
      { year: 2025, revenueYi: 3023.5, netProfitYi: 195.5, fcfYi: 171.5, returnYi: 120.9 },
    ],
  },
  fuyao: {
    companyId: 'fuyao',
    allTimeReturnYi: 417.5,
    allTimeBuybackYi: 0.0,
    allTimeFinancingYi: 6.9,
    returnToFinancing: 60.5,
    mixYear: 2025,
    revenueMix: [{ name: '汽车玻璃', pct: 77.9 }, { name: '浮法玻璃', pct: 12.0 }, { name: '其他', pct: 10.1 }],
    isFinancial: false,
    fiveYear: [
      { year: 2021, revenueYi: 236.0, netProfitYi: 31.5, fcfYi: 33.5, returnYi: 26.1 },
      { year: 2022, revenueYi: 281.0, netProfitYi: 47.6, fcfYi: 27.6, returnYi: 32.6 },
      { year: 2023, revenueYi: 331.6, netProfitYi: 56.3, fcfYi: 31.5, returnYi: 33.9 },
      { year: 2024, revenueYi: 392.5, netProfitYi: 75.0, fcfYi: 30.8, returnYi: 47.0 },
      { year: 2025, revenueYi: 457.9, netProfitYi: 93.1, fcfYi: 58.9, returnYi: 54.8 },
    ],
  },
  cypc: {
    companyId: 'cypc',
    allTimeReturnYi: 2264.2,
    allTimeBuybackYi: 0.0,
    allTimeFinancingYi: 1285.8,
    returnToFinancing: 1.8,
    mixYear: 2025,
    revenueMix: [{ name: '境内水电', pct: 87.7 }, { name: '其他', pct: 12.3 }],
    isFinancial: false,
    fiveYear: [
      { year: 2021, revenueYi: 556.5, netProfitYi: 262.7, fcfYi: 322.6, returnYi: 185.4 },
      { year: 2022, revenueYi: 688.6, netProfitYi: 237.3, fcfYi: 310.1, returnYi: 208.8 },
      { year: 2023, revenueYi: 781.4, netProfitYi: 272.4, fcfYi: 523.3, returnYi: 200.6 },
      { year: 2024, revenueYi: 844.9, netProfitYi: 325.0, fcfYi: 450.1, returnYi: 230.7 },
      { year: 2025, revenueYi: 862.4, netProfitYi: 345.0, fcfYi: 420.7, returnYi: 244.7 },
    ],
  },
  cmcc: {
    companyId: 'cmcc',
    allTimeReturnYi: 4786.9,
    allTimeBuybackYi: 0.0,
    allTimeFinancingYi: 487.0,
    returnToFinancing: 9.8,
    mixYear: 2025,
    revenueMix: [{ name: '无线上网', pct: 35.1 }, { name: '应用信息服务', pct: 24.6 }, { name: '其他', pct: 40.3 }],
    isFinancial: false,
    fiveYear: [
      { year: 2021, revenueYi: 8482.6, netProfitYi: 1159.4, fcfYi: 1074.5, returnYi: 447.3 },
      { year: 2022, revenueYi: 9372.6, netProfitYi: 1254.6, fcfYi: 911.6, returnYi: 827.8 },
      { year: 2023, revenueYi: 10093.1, netProfitYi: 1317.7, fcfYi: 1225.2, returnYi: 943.9 },
      { year: 2024, revenueYi: 10407.6, netProfitYi: 1383.7, fcfYi: 1597.6, returnYi: 1005.4 },
      { year: 2025, revenueYi: 10501.9, netProfitYi: 1371.0, fcfYi: 759.7, returnYi: 1018.1 },
    ],
  },
  ctcc: {
    companyId: 'ctcc',
    allTimeReturnYi: 1181.9,
    allTimeBuybackYi: 0.0,
    allTimeFinancingYi: 470.9,
    returnToFinancing: 2.5,
    mixYear: 2025,
    revenueMix: [{ name: '移动通信', pct: 39.6 }, { name: '产业数字化', pct: 27.8 }, { name: '其他', pct: 32.6 }],
    isFinancial: false,
    fiveYear: [
      { year: 2021, revenueYi: 4341.6, netProfitYi: 259.5, fcfYi: 540.2, returnYi: 155.6 },
      { year: 2022, revenueYi: 4749.7, netProfitYi: 275.9, fcfYi: 457.1, returnYi: 179.3 },
      { year: 2023, revenueYi: 5078.4, netProfitYi: 304.5, fcfYi: 484.5, returnYi: 213.4 },
      { year: 2024, revenueYi: 5235.7, netProfitYi: 330.1, fcfYi: 550.0, returnYi: 237.7 },
      { year: 2025, revenueYi: 5239.2, netProfitYi: 331.8, fcfYi: 513.7, returnYi: 248.9 },
    ],
  },
  focus_media: {
    companyId: 'focus_media',
    allTimeReturnYi: 377.3,
    allTimeBuybackYi: 15.3,
    allTimeFinancingYi: 450.6,
    returnToFinancing: 0.8,
    mixYear: 2025,
    revenueMix: [{ name: '楼宇媒体', pct: 94.3 }, { name: '影院媒体', pct: 5.0 }, { name: '其他', pct: 0.7 }],
    isFinancial: false,
    fiveYear: [
      { year: 2021, revenueYi: 148.4, netProfitYi: 60.6, fcfYi: 93.4, returnYi: 48.8 },
      { year: 2022, revenueYi: 94.2, netProfitYi: 27.9, fcfYi: 66.0, returnYi: 60.7 },
      { year: 2023, revenueYi: 119.0, netProfitYi: 48.3, fcfYi: 74.0, returnYi: 47.7 },
      { year: 2024, revenueYi: 122.6, netProfitYi: 51.6, fcfYi: 63.2, returnYi: 47.7 },
      { year: 2025, revenueYi: 127.6, netProfitYi: 29.5, fcfYi: 70.5, returnYi: 49.1 },
    ],
  },
  yunnan_baiyao: {
    companyId: 'yunnan_baiyao',
    allTimeReturnYi: 322.4,
    allTimeBuybackYi: 27.6,
    allTimeFinancingYi: 526.0,
    returnToFinancing: 0.6,
    mixYear: 2025,
    revenueMix: [{ name: '医药商业', pct: 60.9 }, { name: '医药工业', pct: 38.9 }, { name: '其他', pct: 0.2 }],
    isFinancial: false,
    fiveYear: [
      { year: 2021, revenueYi: 363.7, netProfitYi: 28.0, fcfYi: 46.9, returnYi: 20.5 },
      { year: 2022, revenueYi: 364.9, netProfitYi: 30.0, fcfYi: 27.6, returnYi: 34.4 },
      { year: 2023, revenueYi: 391.1, netProfitYi: 40.9, fcfYi: 29.3, returnYi: 37.1 },
      { year: 2024, revenueYi: 400.3, netProfitYi: 47.5, fcfYi: 36.2, returnYi: 21.1 },
      { year: 2025, revenueYi: 411.9, netProfitYi: 51.5, fcfYi: 41.2, returnYi: 28.2 },
    ],
  },
  mindray: {
    companyId: 'mindray',
    allTimeReturnYi: 388.4,
    allTimeBuybackYi: 20.0,
    allTimeFinancingYi: 59.3,
    returnToFinancing: 6.5,
    mixYear: 2025,
    revenueMix: [{ name: '体外诊断', pct: 36.8 }, { name: '生命信息支持', pct: 29.6 }, { name: '其他', pct: 33.6 }],
    isFinancial: false,
    fiveYear: [
      { year: 2021, revenueYi: 252.7, netProfitYi: 80.0, fcfYi: 76.0, returnYi: 52.4 },
      { year: 2022, revenueYi: 303.7, netProfitYi: 96.1, fcfYi: 102.3, returnYi: 64.6 },
      { year: 2023, revenueYi: 349.3, netProfitYi: 115.8, fcfYi: 83.7, returnYi: 70.3 },
      { year: 2024, revenueYi: 367.3, netProfitYi: 116.7, fcfYi: 104.7, returnYi: 76.0 },
      { year: 2025, revenueYi: 332.8, netProfitYi: 81.4, fcfYi: 81.1, returnYi: 53.1 },
    ],
  },
  zijin: {
    companyId: 'zijin',
    allTimeReturnYi: 853.0,
    allTimeBuybackYi: 47.3,
    allTimeFinancingYi: 224.3,
    returnToFinancing: 3.8,
    mixYear: 2025,
    revenueMix: [{ name: '黄金业务', pct: 32.6 }, { name: '铜业务', pct: 18.5 }, { name: '其他', pct: 48.9 }],
    isFinancial: false,
    fiveYear: [
      { year: 2021, revenueYi: 2251.0, netProfitYi: 156.7, fcfYi: 59.2, returnYi: 52.7 },
      { year: 2022, revenueYi: 2703.3, netProfitYi: 200.4, fcfYi: 38.8, returnYi: 57.6 },
      { year: 2023, revenueYi: 2934.0, netProfitYi: 211.2, fcfYi: 64.3, returnYi: 65.8 },
      { year: 2024, revenueYi: 3036.4, netProfitYi: 320.5, fcfYi: 240.6, returnYi: 101.0 },
      { year: 2025, revenueYi: 3490.8, netProfitYi: 517.8, fcfYi: 444.5, returnYi: 169.5 },
    ],
  },
  wanhua: {
    companyId: 'wanhua',
    allTimeReturnYi: 571.9,
    allTimeBuybackYi: 5.0,
    allTimeFinancingYi: 551.3,
    returnToFinancing: 1.0,
    mixYear: 2025,
    revenueMix: [{ name: '石化系列', pct: 38.4 }, { name: '聚氨酯系列', pct: 34.2 }, { name: '其他', pct: 27.4 }],
    isFinancial: false,
    fiveYear: [
      { year: 2021, revenueYi: 1455.4, netProfitYi: 246.5, fcfYi: 9.2, returnYi: 78.5 },
      { year: 2022, revenueYi: 1655.7, netProfitYi: 162.3, fcfYi: 36.8, returnYi: 50.2 },
      { year: 2023, revenueYi: 1753.6, netProfitYi: 168.2, fcfYi: -163.0, returnYi: 51.0 },
      { year: 2024, revenueYi: 1820.7, netProfitYi: 130.3, fcfYi: -57.8, returnYi: 39.2 },
      { year: 2025, revenueYi: 2032.3, netProfitYi: 125.3, fcfYi: 23.9, returnYi: 44.1 },
    ],
  },
};

export function getCompanyOnePage(id: CompanyId): CompanyOnePageRecord | null {
  return COMPANY_ONEPAGE_DATA[id] ?? null;
}
