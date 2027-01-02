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
        verb: pj?.verb ?? visual.physical.verb,
        product: pj?.product ?? visual.physical.product,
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
        verb: pj?.verb ?? visual.physical.verb,
        product: pj?.product ?? visual.physical.product,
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
 * 紧凑数量格式（适配 2 列 Bento 卡片单行展示，避免长数字换行）：
 * - < 1 万：整数（如 53、432、1,250）
 * - 1 万 ~ 1 亿：以“万”为单位（如 24.1万、1250万）
 * - ≥ 1 亿：以“亿”为单位（如 1.2亿）
 */
function fmtCompactQty(val: number): string {
  const safe = Number.isFinite(val) ? val : 0;
  const abs = Math.abs(safe);
  const sign = safe < 0 ? '-' : '';
  if (abs >= 1e8) {
    return `${sign}${(abs / 1e8).toFixed(1)}亿`;
  }
  if (abs >= 1e4) {
    const wan = abs / 1e4;
    return wan >= 1000 ? `${sign}${Math.round(wan)}万` : `${sign}${wan.toFixed(1)}万`;
  }
  return `${sign}${Math.round(abs).toLocaleString('zh-CN')}`;
}

/**
 * 428 家扩展公司直接读取后端 physicalJson.verb + physicalJson.product（每家公司真实核心产品）
 * 生成自然、克制的单行「动词 + 金额 + 核心产品」短句
 */
function formatExtendedBusinessLine(c: ComputedCompany): string {
  const rev = fmtCompact(c.revenue);
  const verb = (c.physical.verb || '').trim();
  const product = (c.physical.product || '').trim();
  if (verb) {
    return product ? `${verb} ${rev}${product}` : `${verb} ${rev}`;
  }
  if (c.physical.type === 'bank') {
    return `收息 ${rev}`;
  }
  return `创收 ${rev}`;
}

/**
 * 按行业/公司业务语境生成统一「动词 + 数量/金额 + 产品/业务」单行短句
 */
export function formatOwnerOutputLine(c: ComputedCompany): string {
  const isPlaceholderPhysical =
    c.physical.unitName === '份公司权益' ||
    c.physical.unitName === '份年度实业产出' ||
    c.physical.totalOutput <= 0;
  if (isPlaceholderPhysical) {
    return formatExtendedBusinessLine(c);
  }

  const qty = fmtCompactQty(c.physicalVal);
  const hasCnScale = qty.endsWith('万') || qty.endsWith('亿');
  const sep = hasCnScale ? '' : ' ';

  if (c.physical.type === 'bank') {
    if (c.id === 'pingan') {
      return `收保费 ${fmtCompact(c.revenue)}`;
    }
    return `收息 ${fmtCompact(c.revenue)}`;
  }

  switch (c.id) {
    case 'moutai':
      return `售出 ${qty}${sep}瓶茅台`;
    case 'wuliangye':
      return `售出 ${qty}${sep}瓶五粮液`;
    case 'yili':
      return `卖出 ${qty}${sep}箱牛奶`;
    case 'midea':
    case 'gree':
      return `交付 ${qty}${sep}台空调`;
    case 'haier':
      return `交付 ${qty}${sep}台冰箱`;
    case 'fuyao':
      return `生产 ${qty}${sep}㎡玻璃`;
    case 'cypc':
      return `发出 ${qty}${sep}度电`;
    case 'shenhua':
      return `开采 ${qty}${sep}吨煤炭`;
    case 'cnooc':
    case 'petrochina':
      return `产出 ${qty}${sep}桶油气`;
    case 'cmcc':
    case 'ctcc':
      return `服务 ${qty}${sep}位用户`;
    case 'focus_media':
      return `点亮 ${qty}${sep}块电梯屏`;
    case 'mindray':
      return `交付 ${qty}${sep}台设备`;
    case 'yunnan_baiyao':
      return `售出 ${qty}${sep}支牙膏`;
    case 'zijin':
      return `开采 ${qty}${sep}克黄金`;
    case 'wanhua':
      return `生产 ${qty}${sep}吨材料`;
    default:
      return `产出 ${qty}${sep}${c.physical.shortUnit || c.physical.unitName}`;
  }
}
