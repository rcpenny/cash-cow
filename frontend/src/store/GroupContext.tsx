import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { buildComputedCompanyFromApi } from '@/domain/calculator';
import type {
  BackendCompany,
  BackendFeedbackListResponse,
  BackendHoldingSummaryItem,
  CompaniesCatalogResponse,
  CompanyId,
  ComputedCompany,
  HoldingGroupSummaryResponse,
  PersistedGroupData,
  PunchRecord,
  SheetTarget,
  TabKey,
} from '@/domain/types';
import { triggerHaptic } from '@/platform/haptic';
import { ApiError, apiRequest } from '@/platform/request';

export const MAX_ACTIVE_SLOTS = 20;
export const MAX_HOLDING_SHARES = 10_000_000;

interface ActivePunchInfo {
  record: PunchRecord;
  holeNumber: number;
}

interface GroupContextValue {
  order: CompanyId[];
  holdings: Record<CompanyId, number>;
  list: ComputedCompany[];
  activeTab: TabKey;
  openSheetId: SheetTarget;
  punchHistory: PunchRecord[];
  remainingPunches: number;
  catalogCapWarning: string | null;
  lastActionError: string | null;
  unreadReplyCount: number;
  catalogPresetCompanyId: CompanyId | null;
  justAddedId: CompanyId | null;
  backendStatus: 'connecting' | 'online' | 'offline';
  catalogCompanies: BackendCompany[];
  groupSummary: HoldingGroupSummaryResponse | null;
  punchBusy: boolean;
  getComputedCompany: (id: CompanyId, overrideShares?: number) => ComputedCompany;

  setActiveTab: (tab: TabKey) => void;
  openSheet: (target: SheetTarget) => void;
  openBuybackCatalog: (id: CompanyId) => void;
  closeSheet: () => void;
  retryBootstrap: () => void;
  refreshUnreadReplies: () => Promise<void>;
  markFeedbacksRead: () => Promise<void>;
  setUnreadReplyCount: (n: number) => void;
  clearLastActionError: () => void;
  addCompany: (id: CompanyId, opts?: { shares?: number; reason?: string }) => Promise<boolean>;
  removeCompany: (id: CompanyId) => Promise<boolean>;
  getActivePunchInfo: (id: CompanyId) => ActivePunchInfo | null;
  saveShares: (id: CompanyId, shares: number) => Promise<boolean>;
}

const GroupContext = createContext<GroupContextValue | null>(null);

export const GroupProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [order, setOrder] = useState<CompanyId[]>([]);
  const [holdings, setHoldings] = useState<Record<CompanyId, number>>({});
  const [punchHistory, setPunchHistory] = useState<PunchRecord[]>([]);
  const [backendStatus, setBackendStatus] = useState<'connecting' | 'online' | 'offline'>('connecting');
  const [catalogCompanies, setCatalogCompanies] = useState<BackendCompany[]>([]);
  const [fxRates, setFxRates] = useState<Record<string, number>>({});
  const [groupSummary, setGroupSummary] = useState<HoldingGroupSummaryResponse | null>(null);
  const [punchBusy, setPunchBusy] = useState(false);

  const remainingPunches = Math.max(0, MAX_ACTIVE_SLOTS - punchHistory.length);

  const [activeTab, setActiveTabState] = useState<TabKey>('ledger');
  const [openSheetId, setOpenSheetId] = useState<SheetTarget>(null);
  const [catalogCapWarning, setCatalogCapWarning] = useState<string | null>(null);
  const [lastActionError, setLastActionError] = useState<string | null>(null);
  const [unreadReplyCount, setUnreadReplyCount] = useState<number>(0);
  const [catalogPresetCompanyId, setCatalogPresetCompanyId] = useState<CompanyId | null>(null);
  const [justAddedId, setJustAddedId] = useState<CompanyId | null>(null);
  const markReadPromiseRef = useRef<Promise<void> | null>(null);

  const refreshGroupSummary = useCallback(() => {
    apiRequest<HoldingGroupSummaryResponse>({ path: '/api/v1/holdings/summary', method: 'GET' })
      .then((res) => setGroupSummary(res))
      .catch(() => setGroupSummary(null));
  }, []);

  const applyRemoteState = useCallback((remote: PersistedGroupData) => {
    if (remote?.order !== undefined) {
      setOrder(remote.order);
    } else if (remote?.holdings) {
      const derivedOrder = (Object.keys(remote.holdings) as CompanyId[]).filter(
        (id) => (remote.holdings[id] || 0) > 0
      );
      setOrder(derivedOrder);
    }
    if (remote?.holdings) {
      const nextHoldings: Record<CompanyId, number> = {};
      Object.entries(remote.holdings).forEach(([k, v]) => {
        if (typeof v === 'number') nextHoldings[k] = v;
      });
      setHoldings(nextHoldings);
    }
    if (remote?.punchHistory !== undefined) {
      setPunchHistory(remote.punchHistory);
    }
  }, []);

  const markFeedbacksRead = useCallback(async () => {
    const task = (async () => {
      try {
        await apiRequest({ path: '/api/v1/feedbacks/read', method: 'POST' });
        setUnreadReplyCount(0);
      } catch {
        // ignore transient errors; unread state will re-sync on next refresh
      }
    })();
    markReadPromiseRef.current = task;
    try {
      await task;
    } finally {
      if (markReadPromiseRef.current === task) {
        markReadPromiseRef.current = null;
      }
    }
  }, []);

  const refreshUnreadReplies = useCallback(async () => {
    if (markReadPromiseRef.current) {
      await markReadPromiseRef.current;
    }
    try {
      const res = await apiRequest<BackendFeedbackListResponse>({
        path: '/api/v1/feedbacks',
        method: 'GET',
      });
      setUnreadReplyCount(Number(res?.unreadReplyCount) || 0);
    } catch {
      // ignore transient errors
    }
  }, []);

  const loadInitialData = useCallback(() => {
    setBackendStatus('connecting');
    apiRequest<CompaniesCatalogResponse>({ path: '/api/v1/companies', method: 'GET' })
      .then((res) => {
        if (Array.isArray(res?.companies)) {
          setCatalogCompanies(res.companies);
        }
        if (Array.isArray(res?.fxRates)) {
          const map: Record<string, number> = {};
          res.fxRates.forEach((fx) => {
            const rate = Number(fx.rateToCny);
            if (!Number.isNaN(rate) && rate > 0) map[fx.currency] = rate;
          });
          setFxRates(map);
        }
      })
      .catch(() => {});

    apiRequest<PersistedGroupData>({ path: '/api/v1/bootstrap', method: 'GET' })
      .then((remote) => {
        applyRemoteState(remote);
        setBackendStatus('online');
        refreshGroupSummary();
        void refreshUnreadReplies();
      })
      .catch(() => {
        setBackendStatus('offline');
      });
  }, [applyRemoteState, refreshGroupSummary, refreshUnreadReplies]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const retryBootstrap = useCallback(() => {
    loadInitialData();
  }, [loadInitialData]);

  const clearLastActionError = useCallback(() => {
    setLastActionError(null);
  }, []);

  const companyById = useMemo(() => {
    const map: Partial<Record<CompanyId, BackendCompany>> = {};
    catalogCompanies.forEach((c) => {
      map[c.id] = c;
    });
    return map;
  }, [catalogCompanies]);

  const holdingSummaryById = useMemo(() => {
    const map: Partial<Record<CompanyId, BackendHoldingSummaryItem>> = {};
    groupSummary?.holdings?.forEach((h) => {
      map[h.companyId] = h;
    });
    return map;
  }, [groupSummary]);

  const getComputedCompany = useCallback(
    (id: CompanyId, overrideShares?: number): ComputedCompany => {
      const targetShares = overrideShares !== undefined ? overrideShares : holdings[id] || 0;
      return buildComputedCompanyFromApi(
        id,
        targetShares,
        holdingSummaryById[id],
        companyById[id],
        fxRates
      );
    },
    [holdings, holdingSummaryById, companyById, fxRates]
  );

  const list = useMemo(
    () => order.map((id) => getComputedCompany(id)),
    [order, getComputedCompany]
  );

  const setActiveTab = useCallback((tab: TabKey) => {
    setActiveTabState(tab);
  }, []);

  const openSheet = useCallback((target: SheetTarget) => {
    setCatalogPresetCompanyId(null);
    setOpenSheetId(target);
  }, []);

  const openBuybackCatalog = useCallback((id: CompanyId) => {
    setCatalogPresetCompanyId(id);
    setOpenSheetId('__company_catalog__');
  }, []);

  const closeSheet = useCallback(() => {
    setOpenSheetId(null);
    setCatalogPresetCompanyId(null);
    setCatalogCapWarning(null);
    setLastActionError(null);
  }, []);

  const getActivePunchInfo = useCallback(
    (id: CompanyId): ActivePunchInfo | null => {
      for (let i = 0; i < punchHistory.length; i++) {
        const rec = punchHistory[i];
        if (rec.companyId === id) {
          return {
            record: rec,
            holeNumber: i + 1,
          };
        }
      }
      return null;
    },
    [punchHistory]
  );

  // 加入展柜 / 直接确认落孔（无盲盒倒计时）：
  // - 若公司已在永久打孔席位中（之前清仓为 0 股），直接 POST /api/v1/holdings/shares 买回（免耗孔）；
  // - 若为新公司，直接落孔（支持 0 股先占席位），落库后静默入柜。
  const addCompany = useCallback(
    async (id: CompanyId, opts?: { shares?: number; reason?: string }): Promise<boolean> => {
      const targetShares = opts?.shares !== undefined ? Math.max(0, Math.round(opts.shares)) : 0;
      const alreadyPunched = punchHistory.some((rec) => rec.companyId === id);
      const totalShares = companyById[id]?.totalShares || 0;
      const effectiveMax =
        totalShares > 0 ? Math.min(totalShares, MAX_HOLDING_SHARES) : MAX_HOLDING_SHARES;

      if (targetShares > MAX_HOLDING_SHARES) {
        setCatalogCapWarning('单家公司持股数不能超过 1000 万股');
        return false;
      }
      if (targetShares > effectiveMax) {
        setCatalogCapWarning('持股数不能超过该公司总股本');
        return false;
      }

      if (alreadyPunched) {
        if (targetShares <= 0) {
          setCatalogCapWarning('买回持股数须大于 0 股');
          return false;
        }
        setPunchBusy(true);
        try {
          const remote = await apiRequest<PersistedGroupData>({
            path: '/api/v1/holdings/shares',
            method: 'POST',
            data: { companyId: id, shares: targetShares },
          });
          applyRemoteState(remote);
          refreshGroupSummary();
          setCatalogCapWarning(null);
          setOpenSheetId(null);
          setActiveTabState('ledger');
          setJustAddedId(id);
          setTimeout(() => setJustAddedId((curr) => (curr === id ? null : curr)), 1500);
          triggerHaptic('medium');
          return true;
        } catch (err) {
          setCatalogCapWarning(err instanceof ApiError ? err.message : '买回失败，请稍后重试');
          return false;
        } finally {
          setPunchBusy(false);
        }
      }

      if (punchHistory.length >= MAX_ACTIVE_SLOTS) {
        setCatalogCapWarning('20 孔打孔卡已全部用满');
        return false;
      }

      setPunchBusy(true);
      let punchedOk = false;
      try {
        let remote = await apiRequest<PersistedGroupData>({
          path: '/api/v1/punches',
          method: 'POST',
          data: {
            companyId: id,
            reason: opts?.reason?.trim() || '',
          },
        });
        punchedOk = true;
        applyRemoteState(remote);
        refreshGroupSummary();

        if (targetShares > 0) {
          remote = await apiRequest<PersistedGroupData>({
            path: '/api/v1/holdings/shares',
            method: 'POST',
            data: {
              companyId: id,
              shares: targetShares,
            },
          });
          applyRemoteState(remote);
          refreshGroupSummary();
        }
        setCatalogCapWarning(null);
        setActiveTabState('ledger');
        if (targetShares === 0) {
          setOpenSheetId('__punch_card__');
        } else {
          setOpenSheetId(null);
          setJustAddedId(id);
          setTimeout(() => setJustAddedId((curr) => (curr === id ? null : curr)), 1500);
        }
        triggerHaptic('medium');
        return true;
      } catch (err) {
        const msg = err instanceof ApiError ? err.message : '落孔失败，请确认后端已启动';
        setCatalogCapWarning(punchedOk ? `已落孔占席，但持股保存失败：${msg}` : msg);
        return false;
      } finally {
        setPunchBusy(false);
      }
    },
    [punchHistory, companyById, applyRemoteState, refreshGroupSummary]
  );

  // 清仓：持股数置为 0（移出展柜，保留永久打孔席位，以后买回不耗孔）
  const removeCompany = useCallback(
    async (id: CompanyId): Promise<boolean> => {
      setPunchBusy(true);
      try {
        const remote = await apiRequest<PersistedGroupData>({
          path: '/api/v1/holdings/shares',
          method: 'POST',
          data: { companyId: id, shares: 0 },
        });
        applyRemoteState(remote);
        refreshGroupSummary();
        setCatalogCapWarning(null);
        setLastActionError(null);
        triggerHaptic('medium');
        return true;
      } catch (err) {
        const msg = err instanceof ApiError ? err.message : '清仓失败，请稍后重试';
        setLastActionError(msg);
        return false;
      } finally {
        setPunchBusy(false);
      }
    },
    [applyRemoteState, refreshGroupSummary]
  );

  const saveShares = useCallback(
    async (id: CompanyId, shares: number): Promise<boolean> => {
      const cleanShares = Math.max(0, Math.round(shares));
      setPunchBusy(true);
      setLastActionError(null);
      try {
        const remote = await apiRequest<PersistedGroupData>({
          path: '/api/v1/holdings/shares',
          method: 'POST',
          data: { companyId: id, shares: cleanShares },
        });
        applyRemoteState(remote);
        refreshGroupSummary();
        triggerHaptic('medium');
        return true;
      } catch (err) {
        setLastActionError(err instanceof ApiError ? err.message : '保存失败，请确认网络与后端状态');
        return false;
      } finally {
        setPunchBusy(false);
      }
    },
    [applyRemoteState, refreshGroupSummary]
  );

  const value: GroupContextValue = {
    order,
    holdings,
    list,
    activeTab,
    openSheetId,
    punchHistory,
    remainingPunches,
    catalogCapWarning,
    lastActionError,
    unreadReplyCount,
    catalogPresetCompanyId,
    justAddedId,
    backendStatus,
    catalogCompanies,
    groupSummary,
    punchBusy,
    getComputedCompany,
    setActiveTab,
    openSheet,
    openBuybackCatalog,
    closeSheet,
    retryBootstrap,
    refreshUnreadReplies,
    markFeedbacksRead,
    setUnreadReplyCount,
    clearLastActionError,
    addCompany,
    removeCompany,
    getActivePunchInfo,
    saveShares,
  };

  return <GroupContext.Provider value={value}>{children}</GroupContext.Provider>;
};

export function useGroupStore(): GroupContextValue {
  const ctx = useContext(GroupContext);
  if (!ctx) throw new Error('useGroupStore must be used inside GroupProvider');
  return ctx;
}
