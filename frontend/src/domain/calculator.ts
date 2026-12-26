import { getCompanyVisualProfile, SECONDS_PER_YEAR } from './catalog';
import type {
  BackendCompany,
  BackendHoldingSummaryItem,
  CompanyId,
  ComputedCompany,
  TimelineItem,
} from './types';

export const fmtExact = (v: number): string =>
  `¥${Math.round(v).toLocaleString('zh-CN')}`;

export const fmtWan = (v: number): string =>
  v >= 10000 ? `¥${(v / 10000).toFixed(1)}万` : fmtExact(v);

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

export function computeCompanyWithShares(id: CompanyId, shares: number): ComputedCompany {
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
 * 确保藏品页列表、巡视弹窗与总部页 100% 同口径；视觉配置（配色、公仔、台词）仍取自本地 catalog.ts。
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
    return {
      ...visual,
      code: holding.code || visual.code,
      name: holding.name || visual.name,
      alias: holding.alias || visual.alias,
      sector: holding.subSectorName || holding.sectorName || visual.sector,
      totalShares: holding.totalShares || visual.totalShares,
      grossMargin,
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
      grossProfit: holding.grossProfit !== null ? Number(holding.grossProfit) : revCny * grossMargin,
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
    const totalOutput = pj?.totalOutput ?? visual.physical.totalOutput;
    return {
      ...visual,
      code: company.code || visual.code,
      name: company.name || visual.name,
      alias: company.alias || visual.alias,
      sector: company.subSectorName || company.sectorName || visual.sector,
      totalShares,
      grossMargin,
      admission: company.admissionNote || visual.admission,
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

export interface GroupFinancialSummary {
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

export function getSignedDividend2026(
  list: ComputedCompany[],
  signedChecks: Set<string>
): number {
  let signed = 0;
  list.forEach((c) => {
    c.payoutMonths.forEach((p, idx) => {
      if (signedChecks.has(`${c.id}-${idx}`)) {
        signed += c.dividend * p.ratio;
      }
    });
  });
  return signed;
}

export interface TimelineSummary {
  items: TimelineItem[];
  totalDividend: number;
  signedDividend: number;
  totalBuybackVal: number;
  buybackTotalCount: number;
  buybackAckCount: number;
}

export function buildTimeline(
  list: ComputedCompany[],
  signedChecks: Set<string>,
  signedBuybacks: Set<CompanyId>
): TimelineSummary {
  const items: TimelineItem[] = [];
  let totalDividend = 0;
  let signedDividend = 0;
  let totalBuybackVal = 0;
  let buybackTotalCount = 0;
  let buybackAckCount = 0;

  list.forEach((c) => {
    c.payoutMonths.forEach((p, idx) => {
      const checkId = `${c.id}-${idx}`;
      const amount = c.dividend * p.ratio;
      totalDividend += amount;
      if (signedChecks.has(checkId)) signedDividend += amount;
      items.push({
        type: 'dividend',
        date: p.date,
        id: checkId,
        month: p.month,
        label: p.label,
        alias: c.alias,
        name: c.name,
        amount,
      });
    });

    if (c.buyback) {
      const pct = c.buyback.cancelPct;
      const bonusShares = c.shares * (pct / 100);
      const beforePer100M = c.per100M / (1 + pct / 100);
      const valueEq = c.buyback.totalAmount * c.ratio;
      totalBuybackVal += valueEq;
      buybackTotalCount += 1;
      if (signedBuybacks.has(c.id)) buybackAckCount += 1;
      items.push({
        type: 'buyback',
        date: c.buyback.date,
        id: c.id,
        name: c.name,
        alias: c.alias,
        label: c.buyback.label,
        pct,
        bonusShares,
        beforePer100M,
        afterPer100M: c.per100M,
        valueEq,
      });
    }

    (c.events || []).forEach((ev) => {
      items.push({
        type: 'milestone',
        date: ev.date,
        id: ev.id,
        name: c.name,
        alias: c.alias,
        tag: ev.tag,
        title: ev.title,
        summary: ev.summary,
      });
    });
  });

  items.sort((a, b) => b.date.localeCompare(a.date));

  return {
    items,
    totalDividend,
    signedDividend,
    totalBuybackVal,
    buybackTotalCount,
    buybackAckCount,
  };
}
