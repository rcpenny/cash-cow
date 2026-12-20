import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { COMPANIES } from '@/domain/catalog';
import { computeCompanyWithShares, getSignedDividend2026 } from '@/domain/calculator';
import {
  DEFAULT_LIFE_BILLS,
  DEMO_REINVEST_PRICE,
  TRIP_NOTES,
  pickRandomPostcard,
  type CollectedPostcard,
  type LifeBill,
  type TripState,
} from '@/domain/frogWorld';
import type {
  CompanyId,
  ComputedCompany,
  FeedFilter,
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
  return {
    moutai: 0,
    wuliangye: 0,
    cmb: 0,
    midea: 0,
    cypc: 0,
    shenhua: 0,
    tencent: 0,
    yili: 0,
  };
}

function buildDefaultAwayMap(): Partial<Record<CompanyId, TripState>> {
  return {
    midea: {
      companyId: 'midea',
      note: TRIP_NOTES.midea[0],
      departedAt: '今天 09:30',
      charm: 'ticket',
    },
  };
}

function buildDefaultPostcards(): CollectedPostcard[] {
  return [
    {
      uid: 'init-pc-1',
      templateId: 'pc-moutai-chongyang',
      receivedAt: '2026-12-10',
      isNew: true,
      charmUsed: '草根调研本',
    },
  ];
}

export const MAX_ACTIVE_SLOTS = 20;
export const FREE_PUNCH_SLOTS = 4;
export const PACK_PUNCH_SIZE = 4;
export const PACK_PRICE_CNY = 20;
export const MIN_PUNCH_SHARES = 100;
export const UNBOX_REGRET_MS = 10 * 1000;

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
  noiseFiltered: boolean;
  activeTab: TabKey;
  homeMode: HomeMode;
  openSheetId: SheetTarget;
  signedChecks: Set<string>;
  signedBuybacks: Set<CompanyId>;
  readEvents: Set<string>;
  feedFilter: FeedFilter;
  punchHistory: PunchRecord[];
  totalPunchCapacity: number;
  remainingPunches: number;
  feedbackSent: boolean;
  catalogCapWarning: string | null;
  pokedId: CompanyId | null;
  pokeText: string;
  freshStampId: string | null;
  unboxId: CompanyId | null;
  unboxPhase: 'idle' | 'shaking' | 'revealed';
  pendingPunch: PendingPunch | null;
  justAddedId: CompanyId | null;
  // 旅行青蛙式「自主公仔世界」
  awayMap: Partial<Record<CompanyId, TripState>>;
  postcards: CollectedPostcard[];
  unreadPostcardsCount: number;
  selectedCharm: string;
  // 奥马哈金库（复投养新牛 / 实业替我买单）
  signedTotal2026: number;
  vaultSpent: number;
  vaultAvailable: number;
  lifeBills: LifeBill[];
  backendStatus: 'connecting' | 'online' | 'offline';
  groupSummary: HoldingGroupSummaryResponse | null;
  showOnboarding: boolean;
  punchBusy: boolean;

  setActiveTab: (tab: TabKey) => void;
  setHomeMode: (mode: HomeMode) => void;
  toggleNoiseFilter: () => void;
  openSheet: (target: SheetTarget) => void;
  closeSheet: () => void;
  reorderCompanies: (fromId: CompanyId, toId: CompanyId) => void;
  pokeToy: (id: CompanyId) => void;
  clearPoke: () => void;
  toggleSignCheck: (checkId: string) => void;
  toggleSignBuyback: (id: CompanyId) => void;
  toggleReadEvent: (eventId: string) => void;
  setFeedFilter: (filter: FeedFilter) => void;
  buyPunchPack: () => Promise<void>;
  addCompany: (id: CompanyId, opts?: { shares?: number; reason?: string }) => Promise<boolean>;
  removeCompany: (id: CompanyId) => Promise<boolean>;
  getActivePunchInfo: (id: CompanyId) => ActivePunchInfo | null;
  stepShares: (id: CompanyId, delta: number) => void;
  setShares: (id: CompanyId, shares: number) => void;
  sendFeedback: () => void;
  revealUnboxNow: () => void;
  cancelPendingPunch: () => void;
  finishUnbox: () => void;
  dismissOnboarding: () => void;
  setSelectedCharm: (charmId: string) => void;
  dispatchToyTrip: (id?: CompanyId) => CompanyId | null;
  recallToyWithPostcard: (id: CompanyId) => CollectedPostcard | null;
  markAllPostcardsRead: () => void;
  reinvestDividend: (targetId: CompanyId, amount: number) => number;
  payLifeBill: (billId: string, sponsorId?: CompanyId) => boolean;
  addCustomBill: (title: string, annualAmount: number) => void;
  quickSignOneDividend: () => void;
}

const GroupContext = createContext<GroupContextValue | null>(null);

export const GroupProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [order, setOrder] = useState<CompanyId[]>([]);
  const [holdings, setHoldings] = useState<Record<CompanyId, number>>(() => buildEmptyHoldings());
  const [signedChecks, setSignedChecks] = useState<Set<string>>(() => new Set());
  const [signedBuybacks, setSignedBuybacks] = useState<Set<CompanyId>>(() => new Set());
  const [readEvents, setReadEvents] = useState<Set<string>>(() => new Set());
  const [totalPunchCapacity, setTotalPunchCapacity] = useState<number>(FREE_PUNCH_SLOTS);
  const [punchHistory, setPunchHistory] = useState<PunchRecord[]>([]);
  const [awayMap, setAwayMap] = useState<Partial<Record<CompanyId, TripState>>>(() =>
    buildDefaultAwayMap()
  );
  const [postcards, setPostcards] = useState<CollectedPostcard[]>(() => buildDefaultPostcards());
  const [selectedCharm, setSelectedCharm] = useState<string>('ticket');
  const [vaultSpent, setVaultSpent] = useState<number>(0);
  const [lifeBills, setLifeBills] = useState<LifeBill[]>(DEFAULT_LIFE_BILLS);
  const [backendStatus, setBackendStatus] = useState<'connecting' | 'online' | 'offline'>('connecting');
  const [hydrated, setHydrated] = useState(false);
  const [groupSummary, setGroupSummary] = useState<HoldingGroupSummaryResponse | null>(null);
  const [onboardingDismissed, setOnboardingDismissed] = useState(false);
  const [punchBusy, setPunchBusy] = useState(false);
  const sharesTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showOnboarding =
    hydrated && !onboardingDismissed && order.length === 0 && punchHistory.length === 0;

  const remainingPunches = Math.max(0, totalPunchCapacity - punchHistory.length);

  const [noiseFiltered, setNoiseFiltered] = useState(true);
  const [activeTab, setActiveTabState] = useState<TabKey>('home');
  const [homeMode, setHomeMode] = useState<HomeMode>('map');
  const [openSheetId, setOpenSheetId] = useState<SheetTarget>(null);
  const [feedFilter, setFeedFilter] = useState<FeedFilter>('all');
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [catalogCapWarning, setCatalogCapWarning] = useState<string | null>(null);

  const [pokedId, setPokedId] = useState<CompanyId | null>(null);
  const [pokeText, setPokeText] = useState('');
  const pokeIndexRef = useRef<Partial<Record<CompanyId, number>>>({});
  const pokeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [freshStampId, setFreshStampId] = useState<string | null>(null);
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
      setOrder(remote.order.filter((id) => id in COMPANIES));
    } else if (remote?.holdings) {
      const derivedOrder = (Object.keys(remote.holdings) as CompanyId[]).filter(
        (id) => id in COMPANIES && (remote.holdings[id] || 0) > 0
      );
      setOrder(derivedOrder);
    }
    if (remote?.holdings) {
      setHoldings({ ...buildEmptyHoldings(), ...remote.holdings });
    }
    if (typeof remote?.punchCapacity === 'number') {
      setTotalPunchCapacity(remote.punchCapacity);
    }
    if (remote?.punchHistory !== undefined) {
      setPunchHistory(remote.punchHistory);
    }
  }, []);

  // 启动时全部通过后端接口获取状态与集团汇总（不使用本地缓存兜底）
  useEffect(() => {
    let cancelled = false;
    apiRequest<PersistedGroupData>({ path: '/api/v1/bootstrap', method: 'GET' })
      .then((remote) => {
        if (cancelled) return;
        applyRemoteState(remote);
        setHydrated(true);
        setBackendStatus('online');
        refreshGroupSummary();
      })
      .catch(() => {
        if (!cancelled) {
          setBackendStatus('offline');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [applyRemoteState, refreshGroupSummary]);

  const list = useMemo(
    () => order.map((id) => computeCompanyWithShares(id, holdings[id] || 0)),
    [order, holdings]
  );

  const signedTotal2026 = useMemo(
    () => getSignedDividend2026(list, signedChecks),
    [list, signedChecks]
  );
  const vaultAvailable = Math.max(0, Math.round(signedTotal2026 - vaultSpent));
  const unreadPostcardsCount = useMemo(
    () => postcards.filter((p) => p.isNew).length,
    [postcards]
  );

  const setActiveTab = useCallback((tab: TabKey) => {
    setActiveTabState(tab);
    setPokedId(null);
  }, []);

  const toggleNoiseFilter = useCallback(() => {
    setNoiseFiltered((v) => !v);
  }, []);

  const openSheet = useCallback((target: SheetTarget) => {
    setPokedId(null);
    setOpenSheetId(target);
  }, []);

  const closeSheet = useCallback(() => {
    setOpenSheetId(null);
    setCatalogCapWarning(null);
  }, []);

  const reorderCompanies = useCallback(
    (fromId: CompanyId, toId: CompanyId) => {
      if (fromId === toId) return;
      setOrder((prev) => {
        const fromIdx = prev.indexOf(fromId);
        const toIdx = prev.indexOf(toId);
        if (fromIdx === -1 || toIdx === -1) return prev;
        const next = [...prev];
        const [moved] = next.splice(fromIdx, 1);
        next.splice(toIdx, 0, moved);
        void apiRequest<PersistedGroupData>({
          path: '/api/v1/holdings/order',
          method: 'POST',
          data: { order: next },
        })
          .then((remote) => applyRemoteState(remote))
          .catch(() => {});
        return next;
      });
      triggerHaptic('light');
    },
    [applyRemoteState]
  );

  const clearPoke = useCallback(() => {
    if (pokeTimerRef.current) clearTimeout(pokeTimerRef.current);
    setPokedId(null);
  }, []);

  const pokeToy = useCallback(
    (id: CompanyId) => {
      if (pokedId === id) {
        if (pokeTimerRef.current) clearTimeout(pokeTimerRef.current);
        setPokedId(null);
        setOpenSheetId(id);
        return;
      }
      const computed = computeCompanyWithShares(id, holdings[id] || 0);
      const lines = computed.pokeLines;
      const idx = (pokeIndexRef.current[id] || 0) % lines.length;
      pokeIndexRef.current[id] = idx + 1;
      setPokedId(id);
      setPokeText(lines[idx](computed));
      triggerHaptic('light');
      if (pokeTimerRef.current) clearTimeout(pokeTimerRef.current);
      pokeTimerRef.current = setTimeout(() => {
        setPokedId((curr) => (curr === id ? null : curr));
      }, 3800);
    },
    [pokedId, holdings]
  );

  const toggleSignCheck = useCallback((checkId: string) => {
    setSignedChecks((prev) => {
      const next = new Set(prev);
      if (next.has(checkId)) {
        next.delete(checkId);
      } else {
        next.add(checkId);
        triggerHaptic('heavy');
        const key = `div:${checkId}`;
        setFreshStampId(key);
        setTimeout(() => setFreshStampId((curr) => (curr === key ? null : curr)), 700);
      }
      return next;
    });
  }, []);

  const toggleSignBuyback = useCallback((id: CompanyId) => {
    setSignedBuybacks((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
        triggerHaptic('heavy');
        const key = `bb:${id}`;
        setFreshStampId(key);
        setTimeout(() => setFreshStampId((curr) => (curr === key ? null : curr)), 700);
      }
      return next;
    });
  }, []);

  const toggleReadEvent = useCallback((eventId: string) => {
    setReadEvents((prev) => {
      const next = new Set(prev);
      if (next.has(eventId)) next.delete(eventId);
      else next.add(eventId);
      return next;
    });
  }, []);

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
      await apiRequest<PersistedGroupData>({
        path: '/api/v1/punches',
        method: 'POST',
        data: {
          companyId: pending.id,
          reason: pending.reason || '',
        },
      });
      const remote = await apiRequest<PersistedGroupData>({
        path: '/api/v1/holdings/shares',
        method: 'POST',
        data: {
          companyId: pending.id,
          shares: pending.shares,
        },
      });
      applyRemoteState(remote);
      refreshGroupSummary();
      setPendingPunch(null);
      setCatalogCapWarning(null);
      setOnboardingDismissed(false);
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

  // 加入展柜：
  // - 若公司已在永久打孔席位中（之前清仓为 0 股），直接 POST /api/v1/holdings/shares 买回（免耗孔、免盲盒）；
  // - 若为新公司，先进入 10 秒盲盒冷静期（未落库），倒计时归零或点「立刻拆箱」时再调用 POST /api/v1/punches + shares。
  const addCompany = useCallback(
    async (id: CompanyId, opts?: { shares?: number; reason?: string }): Promise<boolean> => {
      const c = COMPANIES[id];
      const targetShares =
        opts?.shares !== undefined
          ? Math.round(opts.shares)
          : holdings[id] || c.demoAddShares || c.defaultShares || c.stepShares;

      if (targetShares <= 0) {
        setCatalogCapWarning('持股数必须大于 0 股');
        return false;
      }

      const alreadyPunched = punchHistory.some((rec) => rec.companyId === id);
      if (alreadyPunched) {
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
      setOnboardingDismissed(false);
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
      holdings,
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
        setAwayMap((prev) => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
        setCatalogCapWarning(null);
        triggerHaptic('medium');
        return true;
      } catch (err) {
        setCatalogCapWarning(err instanceof ApiError ? err.message : '清仓失败，请稍后重试');
        return false;
      } finally {
        setPunchBusy(false);
      }
    },
    [applyRemoteState, refreshGroupSummary]
  );

  const stepShares = useCallback(
    (id: CompanyId, delta: number) => {
      const c = COMPANIES[id];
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

  const sendFeedback = useCallback(() => {
    setFeedbackSent(true);
  }, []);

  const dispatchToyTrip = useCallback(
    (explicitId?: CompanyId): CompanyId | null => {
      const homeCandidates = order.filter((id) => !awayMap[id]);
      const targetId =
        explicitId && order.includes(explicitId) && !awayMap[explicitId]
          ? explicitId
          : homeCandidates[Math.floor(Math.random() * homeCandidates.length)];
      if (!targetId) return null;
      const notes = TRIP_NOTES[targetId];
      const note = notes[Math.floor(Math.random() * notes.length)];
      setAwayMap((prev) => ({
        ...prev,
        [targetId]: {
          companyId: targetId,
          note,
          departedAt: '刚刚出发',
          charm: selectedCharm,
        },
      }));
      triggerHaptic('light');
      return targetId;
    },
    [order, awayMap, selectedCharm]
  );

  const recallToyWithPostcard = useCallback(
    (id: CompanyId): CollectedPostcard | null => {
      const trip = awayMap[id];
      const tpl = pickRandomPostcard(order, id, trip?.charm || selectedCharm);
      const newCard: CollectedPostcard = {
        uid: `pc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        templateId: tpl.id,
        receivedAt: '2026-12-11',
        isNew: true,
        charmUsed: trip?.charm === 'ticket' ? '跨城串门机票' : trip?.charm === 'amulet' ? '十年耐心护身符' : '草根调研本',
      };
      setAwayMap((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      setPostcards((prev) => [newCard, ...prev]);
      triggerHaptic('heavy');
      return newCard;
    },
    [awayMap, order, selectedCharm]
  );

  const markAllPostcardsRead = useCallback(() => {
    setPostcards((prev) => prev.map((p) => (p.isNew ? { ...p, isNew: false } : p)));
  }, []);

  const reinvestDividend = useCallback(
    (targetId: CompanyId, amount: number): number => {
      const spend = Math.min(amount, vaultAvailable);
      if (spend <= 0) return 0;
      const unitPrice = DEMO_REINVEST_PRICE[targetId] || 100;
      const addedShares = Math.max(1, Math.round(spend / unitPrice));
      setHoldings((prev) => ({
        ...prev,
        [targetId]: (prev[targetId] || 0) + addedShares,
      }));
      setVaultSpent((prev) => prev + spend);
      triggerHaptic('heavy');
      return addedShares;
    },
    [vaultAvailable]
  );

  const payLifeBill = useCallback(
    (billId: string, sponsorId?: CompanyId): boolean => {
      const bill = lifeBills.find((b) => b.id === billId);
      if (!bill) return false;
      const remain = Math.max(0, bill.annualAmount - bill.paidAmount);
      if (remain <= 0 || vaultAvailable <= 0) return false;
      const payNow = Math.min(remain, vaultAvailable);
      setLifeBills((prev) =>
        prev.map((b) =>
          b.id === billId
            ? {
                ...b,
                paidAmount: b.paidAmount + payNow,
                paidByCompany: sponsorId || order[0],
              }
            : b
        )
      );
      setVaultSpent((prev) => prev + payNow);
      triggerHaptic('heavy');
      return true;
    },
    [lifeBills, vaultAvailable, order]
  );

  const addCustomBill = useCallback((title: string, annualAmount: number) => {
    const cleanTitle = title.trim();
    if (!cleanTitle || annualAmount <= 0) return;
    setLifeBills((prev) => [
      {
        id: `bill-${Date.now()}`,
        title: cleanTitle,
        emoji: '🧾',
        annualAmount: Math.round(annualAmount),
        paidAmount: 0,
      },
      ...prev,
    ]);
    triggerHaptic('light');
  }, []);

  const quickSignOneDividend = useCallback(() => {
    for (const c of list) {
      for (let i = 0; i < c.payoutMonths.length; i++) {
        const key = `${c.id}-${i}`;
        if (!signedChecks.has(key)) {
          toggleSignCheck(key);
          return;
        }
      }
    }
  }, [list, signedChecks, toggleSignCheck]);

  const dismissOnboarding = useCallback(() => {
    setOnboardingDismissed(true);
  }, []);

  const value: GroupContextValue = {
    order,
    holdings,
    list,
    noiseFiltered,
    activeTab,
    homeMode,
    openSheetId,
    signedChecks,
    signedBuybacks,
    readEvents,
    feedFilter,
    punchHistory,
    totalPunchCapacity,
    remainingPunches,
    feedbackSent,
    catalogCapWarning,
    pokedId,
    pokeText,
    freshStampId,
    unboxId,
    unboxPhase,
    pendingPunch,
    justAddedId,
    awayMap,
    postcards,
    unreadPostcardsCount,
    selectedCharm,
    signedTotal2026,
    vaultSpent,
    vaultAvailable,
    lifeBills,
    backendStatus,
    groupSummary,
    showOnboarding,
    punchBusy,
    setActiveTab,
    setHomeMode,
    toggleNoiseFilter,
    openSheet,
    closeSheet,
    reorderCompanies,
    pokeToy,
    clearPoke,
    toggleSignCheck,
    toggleSignBuyback,
    toggleReadEvent,
    setFeedFilter,
    buyPunchPack,
    addCompany,
    removeCompany,
    getActivePunchInfo,
    stepShares,
    setShares,
    sendFeedback,
    revealUnboxNow,
    cancelPendingPunch,
    finishUnbox,
    dismissOnboarding,
    setSelectedCharm,
    dispatchToyTrip,
    recallToyWithPostcard,
    markAllPostcardsRead,
    reinvestDividend,
    payLifeBill,
    addCustomBill,
    quickSignOneDividend,
  };

  return <GroupContext.Provider value={value}>{children}</GroupContext.Provider>;
};

export function useGroupStore(): GroupContextValue {
  const ctx = useContext(GroupContext);
  if (!ctx) throw new Error('useGroupStore must be used inside GroupProvider');
  return ctx;
}
