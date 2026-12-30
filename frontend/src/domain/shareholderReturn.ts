import type { CompanyId } from './types';

export interface AnnualShareholderReturn {
  year: number;
  dividendPerShare: number;
  /** 注销式回购折合每股（元/股），仅统计真实注销减少股本的回购 */
  cancelBuybackPerShare: number;
  /** 全部实施回购折合每股（元/股） */
  totalBuybackPerShare: number;
}

export interface FiveYearReturnProfile {
  companyId: CompanyId;
  fiveYearDividend: number;
  fiveYearBuyback: number;
  fiveYearCancelBuyback: number;
  fiveYearTotal: number;
  years: AnnualShareholderReturn[];
}

/**
 * 严选 21 家核心 A 股 2021–2025 年每股股东回报（分红 + 回购，单位：元/股）
 * 单一事实来源：docs/core-21-shareholder-return.md（东方财富 F10 公开数据）
 */
export const FIVE_YEAR_SHAREHOLDER_RETURN: Record<string, FiveYearReturnProfile> = {
  moutai: {
    companyId: 'moutai',
    fiveYearDividend: 182.0,
    fiveYearBuyback: 4.8,
    fiveYearCancelBuyback: 4.8,
    fiveYearTotal: 186.8,
    years: [
      { year: 2021, dividendPerShare: 21.68, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2022, dividendPerShare: 25.91, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2023, dividendPerShare: 30.88, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2024, dividendPerShare: 51.55, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2025, dividendPerShare: 51.98, cancelBuybackPerShare: 4.8, totalBuybackPerShare: 4.8 },
    ],
  },
  wuliangye: {
    companyId: 'wuliangye',
    fiveYearDividend: 22.38,
    fiveYearBuyback: 0,
    fiveYearCancelBuyback: 0,
    fiveYearTotal: 22.38,
    years: [
      { year: 2021, dividendPerShare: 3.02, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2022, dividendPerShare: 3.78, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2023, dividendPerShare: 4.67, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2024, dividendPerShare: 5.75, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2025, dividendPerShare: 5.16, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
    ],
  },
  yili: {
    companyId: 'yili',
    fiveYearDividend: 5.8,
    fiveYearBuyback: 0.32,
    fiveYearCancelBuyback: 0.32,
    fiveYearTotal: 6.12,
    years: [
      { year: 2021, dividendPerShare: 0.96, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2022, dividendPerShare: 1.04, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2023, dividendPerShare: 1.2, cancelBuybackPerShare: 0.16, totalBuybackPerShare: 0.16 },
      { year: 2024, dividendPerShare: 1.22, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2025, dividendPerShare: 1.38, cancelBuybackPerShare: 0.16, totalBuybackPerShare: 0.16 },
    ],
  },
  cmb: {
    companyId: 'cmb',
    fiveYearDividend: 9.25,
    fiveYearBuyback: 0,
    fiveYearCancelBuyback: 0,
    fiveYearTotal: 9.25,
    years: [
      { year: 2021, dividendPerShare: 1.52, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2022, dividendPerShare: 1.74, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2023, dividendPerShare: 1.97, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2024, dividendPerShare: 2.0, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2025, dividendPerShare: 2.02, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
    ],
  },
  abc: {
    companyId: 'abc',
    fiveYearDividend: 1.15,
    fiveYearBuyback: 0,
    fiveYearCancelBuyback: 0,
    fiveYearTotal: 1.15,
    years: [
      { year: 2021, dividendPerShare: 0.21, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2022, dividendPerShare: 0.22, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2023, dividendPerShare: 0.23, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2024, dividendPerShare: 0.24, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2025, dividendPerShare: 0.25, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
    ],
  },
  pingan: {
    companyId: 'pingan',
    fiveYearDividend: 12.48,
    fiveYearBuyback: 0.28,
    fiveYearCancelBuyback: 0,
    fiveYearTotal: 12.76,
    years: [
      { year: 2021, dividendPerShare: 2.38, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2022, dividendPerShare: 2.42, cancelBuybackPerShare: 0, totalBuybackPerShare: 0.28 },
      { year: 2023, dividendPerShare: 2.43, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2024, dividendPerShare: 2.55, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2025, dividendPerShare: 2.7, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
    ],
  },
  shenhua: {
    companyId: 'shenhua',
    fiveYearDividend: 11.62,
    fiveYearBuyback: 0,
    fiveYearCancelBuyback: 0,
    fiveYearTotal: 11.62,
    years: [
      { year: 2021, dividendPerShare: 2.54, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2022, dividendPerShare: 2.55, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2023, dividendPerShare: 2.26, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2024, dividendPerShare: 2.26, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2025, dividendPerShare: 2.01, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
    ],
  },
  cnooc: {
    companyId: 'cnooc',
    fiveYearDividend: 4.85,
    fiveYearBuyback: 0,
    fiveYearCancelBuyback: 0,
    fiveYearTotal: 4.85,
    years: [
      { year: 2021, dividendPerShare: 0, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2022, dividendPerShare: 1.28, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2023, dividendPerShare: 1.14, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2024, dividendPerShare: 1.28, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2025, dividendPerShare: 1.14, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
    ],
  },
  petrochina: {
    companyId: 'petrochina',
    fiveYearDividend: 2.03,
    fiveYearBuyback: 0,
    fiveYearCancelBuyback: 0,
    fiveYearTotal: 2.03,
    years: [
      { year: 2021, dividendPerShare: 0.23, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2022, dividendPerShare: 0.42, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2023, dividendPerShare: 0.44, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2024, dividendPerShare: 0.47, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2025, dividendPerShare: 0.47, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
    ],
  },
  midea: {
    companyId: 'midea',
    fiveYearDividend: 15.0,
    fiveYearBuyback: 3.8,
    fiveYearCancelBuyback: 3.45,
    fiveYearTotal: 18.8,
    years: [
      { year: 2021, dividendPerShare: 1.7, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2022, dividendPerShare: 2.5, cancelBuybackPerShare: 1.94, totalBuybackPerShare: 2.14 },
      { year: 2023, dividendPerShare: 3.0, cancelBuybackPerShare: 0.2, totalBuybackPerShare: 0.35 },
      { year: 2024, dividendPerShare: 3.5, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2025, dividendPerShare: 4.3, cancelBuybackPerShare: 1.31, totalBuybackPerShare: 1.31 },
    ],
  },
  gree: {
    companyId: 'gree',
    fiveYearDividend: 13.38,
    fiveYearBuyback: 5.36,
    fiveYearCancelBuyback: 4.28,
    fiveYearTotal: 18.74,
    years: [
      { year: 2021, dividendPerShare: 3.0, cancelBuybackPerShare: 3.74, totalBuybackPerShare: 4.82 },
      { year: 2022, dividendPerShare: 2.0, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2023, dividendPerShare: 2.38, cancelBuybackPerShare: 0.54, totalBuybackPerShare: 0.54 },
      { year: 2024, dividendPerShare: 3.0, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2025, dividendPerShare: 3.0, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
    ],
  },
  haier: {
    companyId: 'haier',
    fiveYearDividend: 3.96,
    fiveYearBuyback: 0.6,
    fiveYearCancelBuyback: 0.4,
    fiveYearTotal: 4.55,
    years: [
      { year: 2021, dividendPerShare: 0.46, cancelBuybackPerShare: 0.16, totalBuybackPerShare: 0.23 },
      { year: 2022, dividendPerShare: 0.57, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2023, dividendPerShare: 0.8, cancelBuybackPerShare: 0.11, totalBuybackPerShare: 0.16 },
      { year: 2024, dividendPerShare: 0.96, cancelBuybackPerShare: 0.13, totalBuybackPerShare: 0.2 },
      { year: 2025, dividendPerShare: 1.16, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
    ],
  },
  fuyao: {
    companyId: 'fuyao',
    fiveYearDividend: 7.45,
    fiveYearBuyback: 0,
    fiveYearCancelBuyback: 0,
    fiveYearTotal: 7.45,
    years: [
      { year: 2021, dividendPerShare: 1.0, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2022, dividendPerShare: 1.25, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2023, dividendPerShare: 1.3, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2024, dividendPerShare: 1.8, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2025, dividendPerShare: 2.1, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
    ],
  },
  cypc: {
    companyId: 'cypc',
    fiveYearDividend: 4.43,
    fiveYearBuyback: 0,
    fiveYearCancelBuyback: 0,
    fiveYearTotal: 4.43,
    years: [
      { year: 2021, dividendPerShare: 0.82, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2022, dividendPerShare: 0.85, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2023, dividendPerShare: 0.82, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2024, dividendPerShare: 0.94, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2025, dividendPerShare: 1.0, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
    ],
  },
  cmcc: {
    companyId: 'cmcc',
    fiveYearDividend: 19.75,
    fiveYearBuyback: 0,
    fiveYearCancelBuyback: 0,
    fiveYearTotal: 19.75,
    years: [
      { year: 2021, dividendPerShare: 2.09, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2022, dividendPerShare: 3.87, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2023, dividendPerShare: 4.41, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2024, dividendPerShare: 4.67, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2025, dividendPerShare: 4.7, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
    ],
  },
  ctcc: {
    companyId: 'ctcc',
    fiveYearDividend: 1.13,
    fiveYearBuyback: 0,
    fiveYearCancelBuyback: 0,
    fiveYearTotal: 1.13,
    years: [
      { year: 2021, dividendPerShare: 0.17, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2022, dividendPerShare: 0.2, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2023, dividendPerShare: 0.23, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2024, dividendPerShare: 0.26, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2025, dividendPerShare: 0.27, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
    ],
  },
  focus_media: {
    companyId: 'focus_media',
    fiveYearDividend: 1.76,
    fiveYearBuyback: 0.04,
    fiveYearCancelBuyback: 0,
    fiveYearTotal: 1.8,
    years: [
      { year: 2021, dividendPerShare: 0.34, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2022, dividendPerShare: 0.42, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2023, dividendPerShare: 0.33, cancelBuybackPerShare: 0, totalBuybackPerShare: 0.04 },
      { year: 2024, dividendPerShare: 0.33, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2025, dividendPerShare: 0.34, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
    ],
  },
  yunnan_baiyao: {
    companyId: 'yunnan_baiyao',
    fiveYearDividend: 7.96,
    fiveYearBuyback: 0.4,
    fiveYearCancelBuyback: 0.4,
    fiveYearTotal: 8.36,
    years: [
      { year: 2021, dividendPerShare: 1.6, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2022, dividendPerShare: 1.52, cancelBuybackPerShare: 0.4, totalBuybackPerShare: 0.4 },
      { year: 2023, dividendPerShare: 2.08, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2024, dividendPerShare: 1.19, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2025, dividendPerShare: 1.58, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
    ],
  },
  mindray: {
    companyId: 'mindray',
    fiveYearDividend: 24.45,
    fiveYearBuyback: 1.65,
    fiveYearCancelBuyback: 1.65,
    fiveYearTotal: 26.1,
    years: [
      { year: 2021, dividendPerShare: 3.5, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2022, dividendPerShare: 4.5, cancelBuybackPerShare: 1.65, totalBuybackPerShare: 1.65 },
      { year: 2023, dividendPerShare: 5.8, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2024, dividendPerShare: 6.27, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2025, dividendPerShare: 4.38, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
    ],
  },
  zijin: {
    companyId: 'zijin',
    fiveYearDividend: 1.63,
    fiveYearBuyback: 0.06,
    fiveYearCancelBuyback: 0.06,
    fiveYearTotal: 1.69,
    years: [
      { year: 2021, dividendPerShare: 0.2, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2022, dividendPerShare: 0.2, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2023, dividendPerShare: 0.25, cancelBuybackPerShare: 0.02, totalBuybackPerShare: 0.02 },
      { year: 2024, dividendPerShare: 0.38, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2025, dividendPerShare: 0.6, cancelBuybackPerShare: 0.04, totalBuybackPerShare: 0.04 },
    ],
  },
  wanhua: {
    companyId: 'wanhua',
    fiveYearDividend: 8.22,
    fiveYearBuyback: 0.16,
    fiveYearCancelBuyback: 0.16,
    fiveYearTotal: 8.38,
    years: [
      { year: 2021, dividendPerShare: 2.5, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2022, dividendPerShare: 1.6, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2023, dividendPerShare: 1.62, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2024, dividendPerShare: 1.25, cancelBuybackPerShare: 0, totalBuybackPerShare: 0 },
      { year: 2025, dividendPerShare: 1.25, cancelBuybackPerShare: 0.16, totalBuybackPerShare: 0.16 },
    ],
  },
};

export function getFiveYearReturn(companyId: CompanyId): FiveYearReturnProfile | null {
  return FIVE_YEAR_SHAREHOLDER_RETURN[companyId] ?? null;
}

/**
 * 大白话资本配置一句话总结（零分析师黑话）
 */
export function getCapitalAllocationSummary(profile: FiveYearReturnProfile): string {
  const paidYears = profile.years.filter((y) => y.dividendPerShare > 0).length;
  if (profile.fiveYearCancelBuyback > 0) {
    return `近 5 年有 ${paidYears} 年真金派现，并实施注销式回购，一股未买也在悄悄增厚你的股权份额。`;
  }
  if (profile.fiveYearBuyback > 0) {
    return `近 5 年有 ${paidYears} 年真金派现，另有少量回购（非注销），主要以现金分红回报股东。`;
  }
  return `近 5 年有 ${paidYears} 年持续真金派现，暂未实施注销式回购。`;
}
