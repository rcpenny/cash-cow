import { COMPANIES, SECONDS_PER_YEAR } from './catalog';
import type { CompanyId, ComputedCompany } from './types';

export const fmtExact = (v: number): string =>
  `¥${Math.round(v).toLocaleString('zh-CN')}`;

export function computeCompanyWithShares(id: CompanyId, shares: number): ComputedCompany {
  const c = COMPANIES[id];
  const ratio = shares / c.totalShares;
  return {
    ...c,
    shares,
    ratio,
    per100M: ratio * 1e8,
    revenue: c.revenue * ratio,
    netProfit: c.netProfit * ratio,
    dividend: c.totalDividend * ratio,
    exclusiveSeconds: SECONDS_PER_YEAR * ratio,
    physicalVal: c.physical.totalOutput * ratio,
  };
}
