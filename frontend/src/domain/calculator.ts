import { getCompanyVisualProfile, SECONDS_PER_YEAR } from './catalog';
import type {
  BackendCompany,
  BackendHoldingSummaryItem,
  CompanyId,
  ComputedCompany,
} from './types';

export const fmtExact = (v: number): string =>
  `¥${Math.round(v).toLocaleString('zh-CN')}`;

/**
 * 紧凑金额格式（适配卡片网格，避免大额数字撑破布局）：
 * - < 10 万：精确整数（如 ¥82,320）
 * - 10 万 ~ 1 亿：以“万”为单位（< 1000 万保留 1 位小数，如 ¥55.8万；≥ 1000 万取整，如 ¥1,250万）
 * - ≥ 1 亿：以“亿”为单位（保留 2 位小数，如 ¥1.25亿）
 */
export const fmtCompact = (v: number): string => {
  const abs = Math.abs(v);
  const sign = v < 0 ? '-' : '';
  if (abs >= 1e8) {
    return `${sign}¥${(abs / 1e8).toFixed(2)}亿`;
  }
  if (abs >= 1e5) {
    const wan = abs / 1e4;
    if (wan >= 1000) {
      return `${sign}¥${Math.round(wan).toLocaleString('zh-CN')}万`;
    }
    return `${sign}¥${wan.toFixed(1)}万`;
  }
  return fmtExact(v);
};

function computeCompanyWithShares(id: CompanyId, shares: number): ComputedCompany {
  const c = getCompanyVisualProfile(id);
  const ratio = shares / c.totalShares;
  const rev = c.revenue * ratio;
  return {
    ...c,
    shares,
    ratio,
    per100M: ratio * 1e8,
    revenue: rev,
    grossProfit: rev * c.grossMargin,
    netProfit: c.netProfit * ratio,
    freeCashFlow: c.freeCashFlow * ratio,
    dividend: c.totalDividend * ratio,
    exclusiveSeconds: SECONDS_PER_YEAR * ratio,
    physicalVal: c.physical.totalOutput * ratio,
  };
}

/**
 * 优先使用后端 API（GET /api/v1/holdings/summary 与 GET /api/v1/companies）构建单公司视图模型，
 * 确保总账、仓库与单公司档案 100% 同口径；离线兜底配置取自本地 catalog.ts。
 */
export function buildComputedCompanyFromApi(
  id: CompanyId,
  shares: number,
  holding?: BackendHoldingSummaryItem,
  company?: BackendCompany,
  fxRates?: Record<string, number>
): ComputedCompany {
  const visual = getCompanyVisualProfile(id, holding || company);
  if (holding && holding.shares === shares) {
    const pj = holding.physicalJson;
    const totalOutput = pj?.totalOutput ?? visual.physical.totalOutput;
    const ratio = holding.totalShares > 0 ? holding.shares / holding.totalShares : 0;
    const revCny = Number(holding.revenueCny) || 0;
    const grossMargin = holding.grossMarginPct !== null ? Number(holding.grossMarginPct) / 100 : 0;
    const roic =
      holding.roicPct !== undefined && holding.roicPct !== null
        ? Number(holding.roicPct) / 100
        : visual.roic ?? null;
    const roe =
      holding.roePct !== undefined && holding.roePct !== null
        ? Number(holding.roePct) / 100
        : visual.roe ?? null;
    const resolvedHealthStatus =
      holding.healthStatus ?? company?.healthStatus ?? visual.healthStatus;
    const dividendWarning =
      resolvedHealthStatus !== undefined
        ? resolvedHealthStatus === 'watch'
        : visual.dividendWarning;
    return {
      ...visual,
      code: holding.code || visual.code,
      name: holding.name || visual.name,
      alias: holding.alias || visual.alias,
      sector: holding.subSectorName || holding.sectorName || visual.sector,
      totalShares: holding.totalShares || visual.totalShares,
      grossMargin,
      roic,
      roe,
      healthNote: holding.healthNote ?? company?.healthNote ?? visual.healthNote,
      healthStatus: resolvedHealthStatus,
      dividendNote: holding.healthNote ?? company?.healthNote ?? visual.dividendNote,
      dividendWarning,
      physical: {
        ...visual.physical,
        unitName: pj?.unitName || visual.physical.unitName,
        shortUnit: pj?.shortUnit || visual.physical.shortUnit,
        totalOutput,
        depositsTotal: pj?.depositsTotal ?? visual.physical.depositsTotal,
      },
      shares: holding.shares,
      ratio,
      per100M: Number(holding.per100M) || 0,
      revenue: revCny,
      grossProfit: revCny * grossMargin,
      netProfit: Number(holding.netProfitCny) || 0,
      freeCashFlow: Number(holding.ownerEarningsCny) || 0,
      dividend: Number(holding.dividendCny) || 0,
      exclusiveSeconds: Number(holding.exclusiveSeconds) || 0,
      physicalVal: holding.physicalVal !== null ? Number(holding.physicalVal) : totalOutput * ratio,
    };
  }

  if (company) {
    const pj = company.physicalJson;
    const totalShares = company.totalShares || visual.totalShares;
    const ratio = totalShares > 0 ? shares / totalShares : 0;
    const reportFx =
      company.reportCurrency && company.reportCurrency !== 'CNY'
        ? fxRates?.[company.reportCurrency] ?? 1
        : 1;
    const divFx =
      company.dividendCurrency && company.dividendCurrency !== 'CNY'
        ? fxRates?.[company.dividendCurrency] ?? 1
        : 1;
    const rev = (Number(company.ttmRevenue) || 0) * reportFx * ratio;
    const grossMargin =
      company.ttmGrossMargin !== undefined && company.ttmGrossMargin !== null
        ? Number(company.ttmGrossMargin)
        : 0;
    const roic =
      company.ttmRoic !== undefined && company.ttmRoic !== null
        ? Number(company.ttmRoic)
        : visual.roic ?? null;
    const roe =
      company.ttmRoe !== undefined && company.ttmRoe !== null
        ? Number(company.ttmRoe)
        : visual.roe ?? null;
    const totalOutput = pj?.totalOutput ?? visual.physical.totalOutput;
    const resolvedHealthStatus = company.healthStatus ?? visual.healthStatus;
    const dividendWarning =
      resolvedHealthStatus !== undefined
        ? resolvedHealthStatus === 'watch'
        : visual.dividendWarning;
    return {
      ...visual,
      code: company.code || visual.code,
      name: company.name || visual.name,
      alias: company.alias || visual.alias,
      sector: company.subSectorName || company.sectorName || visual.sector,
      totalShares,
      grossMargin,
      roic,
      roe,
      healthNote: company.healthNote ?? visual.healthNote,
      healthStatus: resolvedHealthStatus,
      dividendNote: company.healthNote ?? visual.dividendNote,
      dividendWarning,
      physical: {
        ...visual.physical,
        unitName: pj?.unitName || visual.physical.unitName,
        shortUnit: pj?.shortUnit || visual.physical.shortUnit,
        totalOutput,
        depositsTotal: pj?.depositsTotal ?? visual.physical.depositsTotal,
      },
      shares,
      ratio,
      per100M: ratio * 1e8,
      revenue: rev,
      grossProfit: rev * grossMargin,
      netProfit: (Number(company.ttmNetProfit) || 0) * reportFx * ratio,
      freeCashFlow: (Number(company.ttmOwnerEarnings) || 0) * reportFx * ratio,
      dividend: (Number(company.ttmDividend) || 0) * divFx * ratio,
      exclusiveSeconds: SECONDS_PER_YEAR * ratio,
      physicalVal: totalOutput * ratio,
    };
  }

  return computeCompanyWithShares(id, shares);
}

interface GroupFinancialSummary {
  totalRevenue: number;
  totalGrossProfit: number;
  totalNetProfit: number;
  totalFCF: number;
  totalDividend: number;
  grossMarginPct: number;
  netMarginPct: number;
  payoutRatioPct: number;
}

export function computeGroupSummary(list: ComputedCompany[]): GroupFinancialSummary {
  let totalRevenue = 0;
  let totalGrossProfit = 0;
  let totalNetProfit = 0;
  let totalFCF = 0;
  let totalDividend = 0;

  list.forEach((c) => {
    totalRevenue += c.revenue;
    totalGrossProfit += c.grossProfit;
    totalNetProfit += c.netProfit;
    totalFCF += c.freeCashFlow;
    totalDividend += c.dividend;
  });

  const grossMarginPct = totalRevenue > 0 ? (totalGrossProfit / totalRevenue) * 100 : 0;
  const netMarginPct = totalRevenue > 0 ? (totalNetProfit / totalRevenue) * 100 : 0;
  const payoutRatioPct = totalNetProfit > 0 ? (totalDividend / totalNetProfit) * 100 : 0;

  return {
    totalRevenue,
    totalGrossProfit,
    totalNetProfit,
    totalFCF,
    totalDividend,
    grossMarginPct,
    netMarginPct,
    payoutRatioPct,
  };
}

export interface LookThroughSplit {
  retainedProfit: number;
  divRatioPct: number;
  retainedRatioPct: number;
  divPctInt: number;
  retainedPctInt: number;
}

/**
 * 透视盈余「一分两半」：分给你（现金分红） vs 留在公司（继续经营）。
 * 保证所有返回值非负；当净利润 > 0 时，分红占比与留存占比之和恒为 100%。
 */
export function computeLookThroughSplit(
  totalNetProfit: number,
  totalDividend: number
): LookThroughSplit {
  const safeNet = Number.isFinite(totalNetProfit) && totalNetProfit > 0 ? totalNetProfit : 0;
  const safeDiv = Number.isFinite(totalDividend) && totalDividend > 0 ? totalDividend : 0;
  if (safeNet <= 0) {
    return {
      retainedProfit: 0,
      divRatioPct: 0,
      retainedRatioPct: 0,
      divPctInt: 0,
      retainedPctInt: 0,
    };
  }
  const retainedProfit = Math.max(0, safeNet - safeDiv);
  const divRatioPct = Math.min(100, Math.max(0, (safeDiv / safeNet) * 100));
  const retainedRatioPct = Math.max(0, 100 - divRatioPct);
  const divPctInt = Math.round(divRatioPct);
  const retainedPctInt = Math.max(0, 100 - divPctInt);
  return {
    retainedProfit,
    divRatioPct,
    retainedRatioPct,
    divPctInt,
    retainedPctInt,
  };
}

/**
 * 将年度专属运转秒数格式化为可读时长文案（秒 / 分钟 / 小时）
 */
export function formatTotalWorkTime(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) && totalSeconds > 0 ? totalSeconds : 0;
  if (safe >= 3600) {
    return `${(safe / 3600).toFixed(1)} 小时/年`;
  }
  if (safe >= 60) {
    return `${(safe / 60).toFixed(1)} 分钟/年`;
  }
  return `${safe.toFixed(1)} 秒/年`;
}

/**
 * 按行业/公司业务语境生成克制、有差异化的企业主视角经营句式（避免全列表重复同一套词）
 */
export function formatOwnerOutputLine(c: ComputedCompany): string {
  const qty = Math.round(c.physicalVal).toLocaleString();
  const unit = c.physical.unitName;

  if (c.physical.type === 'bank') {
    const dep = Math.round((c.physical.depositsTotal || 0) * c.ratio).toLocaleString();
    if (c.id === 'cmb') {
      return `发放零售贷款 ¥${qty}万 · 吸收存款 ¥${dep}万`;
    }
    if (c.id === 'pingan') {
      return `承保保单 ¥${qty}万 · 管理资产 ¥${dep}万`;
    }
    return `发放实体贷款 ¥${qty}万 · 吸收存款 ¥${dep}万`;
  }

  switch (c.id) {
    case 'moutai':
      return `酒厂替你售出 ${qty} ${unit}`;
    case 'wuliangye':
      return `名下售出 ${qty} ${unit}`;
    case 'yili':
      return `牧场替你卖出 ${qty} ${unit}`;
    case 'midea':
    case 'gree':
    case 'haier':
    case 'fuyao':
      return `工厂替你交付 ${qty} ${unit}`;
    case 'cypc':
      return `电站替你送上 ${qty} ${unit}`;
    case 'shenhua':
      return `矿区替你采出 ${qty} ${unit}`;
    case 'cnooc':
    case 'petrochina':
      return `油田替你产出 ${qty} ${unit}`;
    case 'cmcc':
    case 'ctcc':
      return `名下服务 ${qty} ${unit}`;
    case 'focus_media':
      return `名下点亮 ${qty} ${unit}`;
    case 'mindray':
      return `替你交付 ${qty} ${unit}`;
    case 'yunnan_baiyao':
      return `名下售出 ${qty} ${unit}`;
    case 'zijin':
      return `矿山替你采出 ${qty} ${unit}`;
    case 'wanhua':
      return `工厂替你交付 ${qty} ${unit}`;
    default:
      return `名下售出 ${qty} ${unit}`;
  }
}
