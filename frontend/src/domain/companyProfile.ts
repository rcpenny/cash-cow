import { apiRequest } from '@/platform/request';
import type { CompanyOnePageRecord } from './companyOnePage';
import type { FiveYearReturnProfile } from './shareholderReturn';
import type { CompanyId } from './types';

export interface CompanyProfileData {
  companyId: CompanyId;
  onePage: CompanyOnePageRecord | null;
  fiveYearReturn: FiveYearReturnProfile | null;
}

const profileCache = new Map<CompanyId, CompanyProfileData>();
const inflightRequests = new Map<CompanyId, Promise<CompanyProfileData | null>>();

/**
 * 同步读取进程级内存缓存中的单公司实业档案（含 21 家核心与 428 家 4.0+ 扩展公司）。
 * 未命中时返回 null，由调用方通过 fetchCompanyProfile 按需从后端接口拉取。
 */
export function getCachedCompanyProfile(id: CompanyId): CompanyProfileData | null {
  return profileCache.get(id) ?? null;
}

/**
 * 统一从后端接口拉取单公司实业档案（GET /api/v1/companies/profile?id=<companyId>），
 * 覆盖全部 449 家公司（含 21 家核心公司），并写入内存缓存与并发去重。
 */
export async function fetchCompanyProfile(id: CompanyId): Promise<CompanyProfileData | null> {
  const cached = profileCache.get(id);
  if (cached) {
    return cached;
  }

  const existing = inflightRequests.get(id);
  if (existing) {
    return existing;
  }

  const task = apiRequest<CompanyProfileData>({
    path: `/api/v1/companies/profile?id=${encodeURIComponent(id)}`,
    method: 'GET',
  })
    .then((res) => {
      if (!res || (!res.onePage && !res.fiveYearReturn)) {
        return null;
      }
      const normalized: CompanyProfileData = {
        companyId: res.companyId || id,
        onePage: res.onePage ?? null,
        fiveYearReturn: res.fiveYearReturn ?? null,
      };
      profileCache.set(id, normalized);
      return normalized;
    })
    .finally(() => {
      inflightRequests.delete(id);
    });

  inflightRequests.set(id, task);
  return task;
}
