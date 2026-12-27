import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { getCompanyVisualProfile } from '@/domain/catalog';
import { buildComputedCompanyFromApi } from '@/domain/calculator';
import type {
  BackendCompany,
  BackendFeedbackListResponse,
  BackendHoldingSummaryItem,
  CompaniesCatalogResponse,
  CompanyId,
  ComputedCompany,
  HoldingGroupSummaryResponse,
  HomeMode,
  PersistedGroupData,
  PunchRecord,
  SheetTarget,
  TabKey,
} from '@/domain/types';
import { triggerHaptic } from '@/platform/haptic';
import { ApiError, apiRequest } from '@/platform/request';

function buildEmptyHoldings(): Record<CompanyId, number> {
  return {};
}

export const MAX_ACTIVE_SLOTS = 20;
export const FREE_PUNCH_SLOTS = 4;
export const PACK_PUNCH_SIZE = 4;
export const PACK_PRICE_CNY = 20;
export const MIN_PUNCH_SHARES = 100;
export const MAX_HOLDING_SHARES = 10_000_000;
export const UNBOX_REGRET_MS = 5 * 1000;

export interface PendingPunch {
  id: CompanyId;
  shares: number;
  reason?: string;
}

export interface ActivePunchInfo {
  record: PunchRecord;
  holeNumber: number;
}

interface GroupContextValue {
  order: CompanyId[];
  holdings: Record<CompanyId, number>;
  list: ComputedCompany[];
  activeTab: TabKey;
  homeMode: HomeMode;
  openSheetId: SheetTarget;
  punchHistory: PunchRecord[];
  totalPunchCapacity: number;
  remainingPunches: number;
  feedbackSent: boolean;
  catalogCapWarning: string | null;
  lastActionError: string | null;
  unreadReplyCount: number;
  punchCardExpandTick: number;
  catalogPresetCompanyId: CompanyId | null;
  unboxId: CompanyId | null;
  unboxPhase: 'idle' | 'shaking' | 'revealed';
  pendingPunch: PendingPunch | null;
  justAddedId: CompanyId | null;
  backendStatus: 'connecting' | 'online' | 'offline';
  catalogCompanies: BackendCompany[];
  groupSummary: HoldingGroupSummaryResponse | null;
  punchBusy: boolean;
  getComputedCompany: (id: CompanyId, overrideShares?: number) => ComputedCompany;

  setActiveTab: (tab: TabKey) => void;
  setHomeMode: (mode: HomeMode) => void;
  openSheet: (target: SheetTarget) => void;
  openBuybackCatalog: (id: CompanyId) => void;
  closeSheet: () => void;
  retryBootstrap: () => void;
  refreshUnreadReplies: () => Promise<void>;
  markFeedbacksRead: () => Promise<void>;
  setUnreadReplyCount: (n: number) => void;
  clearLastActionError: () => void;
  triggerExpandPunchCard: () => void;
  reorderCompanies: (fromId: CompanyId, toId: CompanyId) => void;
  buyPunchPack: () => Promise<void>;
  addCompany: (id: CompanyId, opts?: { shares?: number; reason?: string }) => Promise<boolean>;
  removeCompany: (id: CompanyId) => Promise<boolean>;
  getActivePunchInfo: (id: CompanyId) => ActivePunchInfo | null;
  stepShares: (id: CompanyId, delta: number) => void;
  setShares: (id: CompanyId, shares: number) => void;
  saveShares: (id: CompanyId, shares: number) => Promise<boolean>;
  sendFeedback: () => void;
  revealUnboxNow: () => void;
  cancelPendingPunch: () => void;
  finishUnbox: () => void;
}

const GroupContext = createContext<GroupContextValue | null>(null);

export const GroupProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [order, setOrder] = useState<CompanyId[]>([]);
  const [holdings, setHoldings] = useState<Record<CompanyId, number>>(() => buildEmptyHoldings());
  const [totalPunchCapacity, setTotalPunchCapacity] = useState<number>(FREE_PUNCH_SLOTS);
  const [punchHistory, setPunchHistory] = useState<PunchRecord[]>([]);
  const [backendStatus, setBackendStatus] = useState<'connecting' | 'online' | 'offline'>('connecting');
  const [catalogCompanies, setCatalogCompanies] = useState<BackendCompany[]>([]);
  const [fxRates, setFxRates] = useState<Record<string, number>>({});
  const [groupSummary, setGroupSummary] = useState<HoldingGroupSummaryResponse | null>(null);
  const [punchBusy, setPunchBusy] = useState(false);
  const sharesTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const remainingPunches = Math.max(0, totalPunchCapacity - punchHistory.length);

  const [activeTab, setActiveTabState] = useState<TabKey>('home');
  const [homeMode, setHomeMode] = useState<HomeMode>('map');
  const [openSheetId, setOpenSheetId] = useState<SheetTarget>(null);
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [catalogCapWarning, setCatalogCapWarning] = useState<string | null>(null);
  const [lastActionError, setLastActionError] = useState<string | null>(null);
  const [unreadReplyCount, setUnreadReplyCount] = useState<number>(0);
  const [punchCardExpandTick, setPunchCardExpandTick] = useState<number>(0);
  const [catalogPresetCompanyId, setCatalogPresetCompanyId] = useState<CompanyId | null>(null);
  const markReadPromiseRef = useRef<Promise<void> | null>(null);
  const orderRef = useRef<CompanyId[]>([]);
  orderRef.current = order;

  const [unboxId, setUnboxId] = useState<CompanyId | null>(null);
  const [unboxPhase, setUnboxPhase] = useState<'idle' | 'shaking' | 'revealed'>('idle');
  const [pendingPunch, setPendingPunch] = useState<PendingPunch | null>(null);
  const pendingPunchRef = useRef<PendingPunch | null>(null);
  const [justAddedId, setJustAddedId] = useState<CompanyId | null>(null);
  const unboxTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refreshGroupSummary = useCallback(() => {
    apiRequest<HoldingGroupSummaryResponse>({ path: '/api/v1/holdings/summary', method: 'GET' })
      .then((res) => setGroupSummary(res))
      .catch(() => {});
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
    if (typeof remote?.punchCapacity === 'number') {
      setTotalPunchCapacity(remote.punchCapacity);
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

  // 启动时全部通过后端接口获取名录、用户状态与集团汇总（不使用本地缓存兜底）
  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const retryBootstrap = useCallback(() => {
    loadInitialData();
  }, [loadInitialData]);

  const clearLastActionError = useCallback(() => {
    setLastActionError(null);
  }, []);

  const triggerExpandPunchCard = useCallback(() => {
    setPunchCardExpandTick((n) => n + 1);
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
    setFeedbackSent(false);
  }, []);

  const reorderCompanies = useCallback(
    (fromId: CompanyId, toId: CompanyId) => {
      if (fromId === toId) return;
      const prev = orderRef.current;
      const fromIdx = prev.indexOf(fromId);
      const toIdx = prev.indexOf(toId);
      if (fromIdx === -1 || toIdx === -1) return;
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      setOrder(next);
      triggerHaptic('light');
      void apiRequest<PersistedGroupData>({
        path: '/api/v1/holdings/order',
        method: 'POST',
        data: { order: next },
      })
        .then((remote) => applyRemoteState(remote))
        .catch(() => {
          setOrder(prev);
        });
    },
    [applyRemoteState]
  );

  const buyPunchPack = useCallback(async () => {
    setPunchBusy(true);
    try {
      const remote = await apiRequest<PersistedGroupData>({
        path: '/api/v1/orders/punch-pack',
        method: 'POST',
        data: { batches: 1, mockPay: true },
      });
      applyRemoteState(remote);
      setCatalogCapWarning(null);
      triggerHaptic('medium');
    } catch (err) {
      if (err instanceof ApiError) {
        setCatalogCapWarning(err.message);
      } else {
        setCatalogCapWarning('网络异常，请确认后端已启动');
      }
    } finally {
      setPunchBusy(false);
    }
  }, [applyRemoteState]);

  const cancelPendingPunch = useCallback(() => {
    if (unboxTimerRef.current) clearTimeout(unboxTimerRef.current);
    pendingPunchRef.current = null;
    setPendingPunch(null);
    setUnboxId(null);
    setUnboxPhase('idle');
    triggerHaptic('light');
  }, []);

  const commitPendingPunch = useCallback(async () => {
    const pending = pendingPunchRef.current;
    if (!pending) return;
    if (unboxTimerRef.current) clearTimeout(unboxTimerRef.current);
    pendingPunchRef.current = null;
    setPunchBusy(true);
    try {
      let remote = await apiRequest<PersistedGroupData>({
        path: '/api/v1/punches',
        method: 'POST',
        data: {
          companyId: pending.id,
          reason: pending.reason || '',
        },
      });
      if (pending.shares > 0) {
        remote = await apiRequest<PersistedGroupData>({
          path: '/api/v1/holdings/shares',
          method: 'POST',
          data: {
            companyId: pending.id,
            shares: pending.shares,
          },
        });
      }
      applyRemoteState(remote);
      refreshGroupSummary();
      setPendingPunch(null);
      setCatalogCapWarning(null);
      setUnboxPhase('revealed');
      triggerHaptic('heavy');
    } catch (err) {
      setPendingPunch(null);
      setUnboxId(null);
      setUnboxPhase('idle');
      if (err instanceof ApiError) {
        setCatalogCapWarning(err.message);
      } else {
        setCatalogCapWarning('落孔失败，请确认后端已启动');
      }
    } finally {
      setPunchBusy(false);
    }
  }, [applyRemoteState, refreshGroupSummary]);

  const revealUnboxNow = useCallback(() => {
    if (pendingPunchRef.current) {
      void commitPendingPunch();
      return;
    }
    if (unboxTimerRef.current) clearTimeout(unboxTimerRef.current);
    setUnboxPhase('revealed');
    triggerHaptic('heavy');
  }, [commitPendingPunch]);

  const finishUnbox = useCallback(() => {
    const added = unboxId;
    setUnboxId(null);
    setUnboxPhase('idle');
    if (added) {
      setJustAddedId(added);
      setTimeout(() => setJustAddedId((curr) => (curr === added ? null : curr)), 1500);
    }
  }, [unboxId]);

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

  // 加入展柜 / 打孔：
  // - 若公司已在永久打孔席位中（之前清仓为 0 股），直接 POST /api/v1/holdings/shares 买回（免耗孔、免盲盒）；
  // - 若为新公司，先进入 10 秒盲盒冷静期（未落库，允许 shares = 0 仅占席位），倒计时归零或点「立刻拆箱」再落库。
  const addCompany = useCallback(
    async (id: CompanyId, opts?: { shares?: number; reason?: string }): Promise<boolean> => {
      const targetShares = opts?.shares !== undefined ? Math.max(0, Math.round(opts.shares)) : 0;
      const alreadyPunched = punchHistory.some((rec) => rec.companyId === id);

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
          setHomeMode('map');
          setActiveTabState('home');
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
        setCatalogCapWarning(`20 孔打孔卡已全部用满`);
        return false;
      }
      if (remainingPunches <= 0) {
        setCatalogCapWarning(
          `当前打孔额度已用完（已打 ${punchHistory.length} / ${totalPunchCapacity} 孔）。¥${PACK_PRICE_CNY} 可再买 ${PACK_PUNCH_SIZE} 个卡槽`
        );
        return false;
      }

      const pending: PendingPunch = {
        id,
        shares: targetShares,
        reason: opts?.reason?.trim() || undefined,
      };
      pendingPunchRef.current = pending;
      setPendingPunch(pending);
      setCatalogCapWarning(null);
      setOpenSheetId(null);
      setHomeMode('map');
      setActiveTabState('home');

      if (unboxTimerRef.current) clearTimeout(unboxTimerRef.current);
      setUnboxId(id);
      setUnboxPhase('shaking');
      triggerHaptic('medium');
      unboxTimerRef.current = setTimeout(() => {
        void commitPendingPunch();
      }, UNBOX_REGRET_MS);
      return true;
    },
    [
      punchHistory,
      remainingPunches,
      totalPunchCapacity,
      applyRemoteState,
      refreshGroupSummary,
      commitPendingPunch,
    ]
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

  const stepShares = useCallback(
    (id: CompanyId, delta: number) => {
      const c = getCompanyVisualProfile(id);
      const current = holdings[id] || c.stepShares;
      const nextVal = Math.max(Math.max(MIN_PUNCH_SHARES, c.stepShares), current + delta * c.stepShares);
      setHoldings((prev) => ({ ...prev, [id]: nextVal }));
      apiRequest<PersistedGroupData>({
        path: '/api/v1/holdings/shares',
        method: 'POST',
        data: { companyId: id, shares: nextVal },
      })
        .then((remote) => {
          applyRemoteState(remote);
          refreshGroupSummary();
        })
        .catch(() => {});
    },
    [holdings, applyRemoteState, refreshGroupSummary]
  );

  const setShares = useCallback(
    (id: CompanyId, shares: number) => {
      const cleanShares = Math.max(0, Math.round(shares));
      setHoldings((prev) => ({ ...prev, [id]: cleanShares }));
      if (sharesTimerRef.current) clearTimeout(sharesTimerRef.current);
      sharesTimerRef.current = setTimeout(() => {
        apiRequest<PersistedGroupData>({
          path: '/api/v1/holdings/shares',
          method: 'POST',
          data: { companyId: id, shares: cleanShares },
        })
          .then((remote) => {
            applyRemoteState(remote);
            refreshGroupSummary();
          })
          .catch(() => {});
      }, 220);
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

  const sendFeedback = useCallback(() => {
    setFeedbackSent(true);
  }, []);

  const value: GroupContextValue = {
    order,
    holdings,
    list,
    activeTab,
    homeMode,
    openSheetId,
    punchHistory,
    totalPunchCapacity,
    remainingPunches,
    feedbackSent,
    catalogCapWarning,
    lastActionError,
    unreadReplyCount,
    punchCardExpandTick,
    catalogPresetCompanyId,
    unboxId,
    unboxPhase,
    pendingPunch,
    justAddedId,
    backendStatus,
    catalogCompanies,
    groupSummary,
    punchBusy,
    getComputedCompany,
    setActiveTab,
    setHomeMode,
    openSheet,
    openBuybackCatalog,
    closeSheet,
    retryBootstrap,
    refreshUnreadReplies,
    markFeedbacksRead,
    setUnreadReplyCount,
    clearLastActionError,
    triggerExpandPunchCard,
    reorderCompanies,
    buyPunchPack,
    addCompany,
    removeCompany,
    getActivePunchInfo,
    stepShares,
    setShares,
    saveShares,
    sendFeedback,
    revealUnboxNow,
    cancelPendingPunch,
    finishUnbox,
  };

  return <GroupContext.Provider value={value}>{children}</GroupContext.Provider>;
};

export function useGroupStore(): GroupContextValue {
  const ctx = useContext(GroupContext);
  if (!ctx) throw new Error('useGroupStore must be used inside GroupProvider');
  return ctx;
}
