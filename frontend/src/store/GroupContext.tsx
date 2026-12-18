import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { COMPANIES, DEFAULT_IDS } from '@/domain/catalog';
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
import { loadPersistedState, savePersistedState, clearPersistedState } from '@/platform/storage';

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

function buildDefaultHoldings(): Record<CompanyId, number> {
  return {
    moutai: COMPANIES.moutai.defaultShares,
    wuliangye: COMPANIES.wuliangye.defaultShares,
    cmb: COMPANIES.cmb.defaultShares,
    midea: COMPANIES.midea.defaultShares,
    cypc: 0,
    shenhua: 0,
    tencent: 0,
    yili: 0,
  };
}

function buildDefaultPunchHistory(): PunchRecord[] {
  const defaultReasons: Record<string, string> = {
    moutai: '赤水河稀缺产区与顶级现金流，准备拿十年。',
    wuliangye: '浓香龙头分红稳健，估值合理。',
    cmb: '零售之王，高分红率持续回报股东。',
    midea: '全球制造效率标杆，分红回购两手抓。',
  };
  return DEFAULT_IDS.map((id, idx) => ({
    companyId: id,
    code: COMPANIES[id].code,
    name: COMPANIES[id].name,
    date: '2025-01-01',
    punchedAt: `2025-01-01T09:3${idx}:00+08:00`,
    reason: defaultReasons[id],
    active: true,
  }));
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
export const UNDO_GRACE_MS = 10 * 60 * 1000;

export interface ActivePunchInfo {
  record: PunchRecord;
  holeNumber: number;
  canUndo: boolean;
  undoMinutesLeft: number;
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
  purchasedBatches: number;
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
  removeCompany: (id: CompanyId, opts?: { undo?: boolean }) => Promise<boolean>;
  getActivePunchInfo: (id: CompanyId) => ActivePunchInfo | null;
  stepShares: (id: CompanyId, delta: number) => void;
  setShares: (id: CompanyId, shares: number) => void;
  sendFeedback: () => void;
  revealUnboxNow: () => void;
  finishUnbox: () => void;
  resetDemoData: () => void;
  enterOnboardingPreview: () => Promise<void>;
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
  const initial = useMemo(() => loadPersistedState<PersistedGroupData>(), []);

  const [order, setOrder] = useState<CompanyId[]>(() =>
    initial?.order !== undefined ? initial.order.filter((id) => id in COMPANIES) : [...DEFAULT_IDS]
  );
  const [holdings, setHoldings] = useState<Record<CompanyId, number>>(() => ({
    ...(initial?.order !== undefined ? buildEmptyHoldings() : buildDefaultHoldings()),
    ...(initial?.holdings || {}),
  }));
  const [signedChecks, setSignedChecks] = useState<Set<string>>(
    () => new Set(initial?.signedChecks || [])
  );
  const [signedBuybacks, setSignedBuybacks] = useState<Set<CompanyId>>(
    () => new Set(initial?.signedBuybacks || [])
  );
  const [readEvents, setReadEvents] = useState<Set<string>>(
    () => new Set(initial?.readEvents || [])
  );
  const [purchasedBatches, setPurchasedBatches] = useState<number>(
    () => initial?.purchasedBatches ?? 0
  );
  const [punchHistory, setPunchHistory] = useState<PunchRecord[]>(() =>
    initial?.punchHistory !== undefined ? initial.punchHistory : buildDefaultPunchHistory()
  );
  const [awayMap, setAwayMap] = useState<Partial<Record<CompanyId, TripState>>>(() =>
    initial?.awayMap !== undefined ? initial.awayMap : buildDefaultAwayMap()
  );
  const [postcards, setPostcards] = useState<CollectedPostcard[]>(() =>
    initial?.postcards !== undefined ? initial.postcards : buildDefaultPostcards()
  );
  const [selectedCharm, setSelectedCharm] = useState<string>('ticket');
  const [vaultSpent, setVaultSpent] = useState<number>(() => initial?.vaultSpent ?? 0);
  const [lifeBills, setLifeBills] = useState<LifeBill[]>(() =>
    initial?.lifeBills?.length ? initial.lifeBills : DEFAULT_LIFE_BILLS
  );
  const [backendStatus, setBackendStatus] = useState<'connecting' | 'online' | 'offline'>('connecting');
  const [groupSummary, setGroupSummary] = useState<HoldingGroupSummaryResponse | null>(null);
  const [onboardingDismissed, setOnboardingDismissed] = useState(false);
  const [punchBusy, setPunchBusy] = useState(false);
  const hydratedFromBackendRef = useRef(false);
  const skipNextSyncRef = useRef(false);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showOnboarding = !onboardingDismissed && order.length === 0 && punchHistory.length === 0;

  const totalPunchCapacity = FREE_PUNCH_SLOTS + purchasedBatches * PACK_PUNCH_SIZE;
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
  const [justAddedId, setJustAddedId] = useState<CompanyId | null>(null);
  const unboxTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refreshGroupSummary = useCallback(() => {
    apiRequest<HoldingGroupSummaryResponse>({ path: '/api/v1/holdings/summary', method: 'GET' })
      .then((res) => setGroupSummary(res))
      .catch(() => {});
  }, []);

  const applyRemoteState = useCallback((remote: PersistedGroupData) => {
    skipNextSyncRef.current = true;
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
    if (remote?.signedChecks) setSignedChecks(new Set(remote.signedChecks));
    if (remote?.signedBuybacks) setSignedBuybacks(new Set(remote.signedBuybacks));
    if (remote?.readEvents) setReadEvents(new Set(remote.readEvents));
    if (typeof remote?.purchasedBatches === 'number') setPurchasedBatches(remote.purchasedBatches);
    if (remote?.punchHistory !== undefined) setPunchHistory(remote.punchHistory);
    if (remote?.awayMap !== undefined) setAwayMap(remote.awayMap || {});
    if (remote?.postcards !== undefined) setPostcards(remote.postcards || []);
    if (typeof remote?.vaultSpent === 'number') setVaultSpent(remote.vaultSpent);
    if (remote?.lifeBills?.length) setLifeBills(remote.lifeBills);
  }, []);

  // 启动时尝试从本地 Go 后端拉取真实持久化状态与集团汇总（若后端未启动则自动静默回退本地缓存）
  useEffect(() => {
    let cancelled = false;
    apiRequest<PersistedGroupData>({ path: '/api/v1/bootstrap', method: 'GET' })
      .then((remote) => {
        if (cancelled) return;
        applyRemoteState(remote);
        hydratedFromBackendRef.current = true;
        setBackendStatus('online');
        refreshGroupSummary();
      })
      .catch(() => {
        if (!cancelled) setBackendStatus('offline');
      });
    return () => {
      cancelled = true;
    };
  }, [applyRemoteState, refreshGroupSummary]);

  // 自动持久化核心持仓、签收、打孔卡、明信片与金库状态（本地缓存 + Go 后端实时同步）
  useEffect(() => {
    const payload: PersistedGroupData = {
      order,
      holdings,
      signedChecks: Array.from(signedChecks),
      signedBuybacks: Array.from(signedBuybacks),
      readEvents: Array.from(readEvents),
      purchasedBatches,
      punchHistory,
      awayMap,
      postcards,
      vaultSpent,
      lifeBills,
    };
    savePersistedState(payload);

    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }

    if (backendStatus === 'online' && hydratedFromBackendRef.current) {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      syncTimerRef.current = setTimeout(() => {
        apiRequest<PersistedGroupData>({
          path: '/api/v1/state',
          method: 'PUT',
          data: { holdings },
        })
          .then(() => refreshGroupSummary())
          .catch(() => {});
      }, 180);
    }
  }, [
    order,
    holdings,
    signedChecks,
    signedBuybacks,
    readEvents,
    purchasedBatches,
    punchHistory,
    awayMap,
    postcards,
    vaultSpent,
    lifeBills,
    backendStatus,
  ]);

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

  const reorderCompanies = useCallback((fromId: CompanyId, toId: CompanyId) => {
    if (fromId === toId) return;
    setOrder((prev) => {
      const fromIdx = prev.indexOf(fromId);
      const toIdx = prev.indexOf(toId);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
    triggerHaptic('light');
  }, []);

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
    if (backendStatus === 'online') {
      setPunchBusy(true);
      try {
        const remote = await apiRequest<PersistedGroupData>({
          path: '/api/v1/punch-card/buy-pack',
          method: 'POST',
        });
        applyRemoteState(remote);
        setCatalogCapWarning(null);
        triggerHaptic('medium');
        return;
      } catch (err) {
        if (err instanceof ApiError) {
          setCatalogCapWarning(err.message);
          return;
        }
      } finally {
        setPunchBusy(false);
      }
    }
    setPurchasedBatches((prev) => prev + 1);
    setCatalogCapWarning(null);
    triggerHaptic('medium');
  }, [backendStatus, applyRemoteState]);

  const triggerUnbox = useCallback((id: CompanyId) => {
    if (unboxTimerRef.current) clearTimeout(unboxTimerRef.current);
    setUnboxId(id);
    setUnboxPhase('shaking');
    triggerHaptic('medium');
    unboxTimerRef.current = setTimeout(() => {
      setUnboxPhase('revealed');
      triggerHaptic('heavy');
    }, UNBOX_REGRET_MS);
  }, []);

  const revealUnboxNow = useCallback(() => {
    if (unboxTimerRef.current) clearTimeout(unboxTimerRef.current);
    setUnboxPhase('revealed');
    triggerHaptic('heavy');
  }, []);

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
      for (let i = punchHistory.length - 1; i >= 0; i--) {
        const rec = punchHistory[i];
        if (rec.companyId === id && rec.active) {
          let canUndo = false;
          let undoMinutesLeft = 0;
          if (rec.punchedAt) {
            const elapsed = Date.now() - new Date(rec.punchedAt).getTime();
            if (!Number.isNaN(elapsed) && elapsed >= 0 && elapsed <= UNDO_GRACE_MS) {
              canUndo = true;
              undoMinutesLeft = Math.max(1, Math.ceil((UNDO_GRACE_MS - elapsed) / 60000));
            }
          }
          return {
            record: rec,
            holeNumber: i + 1,
            canUndo,
            undoMinutesLeft,
          };
        }
      }
      return null;
    },
    [punchHistory]
  );

  const addCompany = useCallback(
    async (id: CompanyId, opts?: { shares?: number; reason?: string }): Promise<boolean> => {
      const c = COMPANIES[id];
      const targetShares =
        opts?.shares !== undefined
          ? Math.round(opts.shares)
          : holdings[id] || c.demoAddShares || c.defaultShares || c.stepShares;

      if (targetShares <= 0) {
        setCatalogCapWarning('持股数必须大于 0 股。');
        return false;
      }

      if (backendStatus === 'online') {
        setPunchBusy(true);
        try {
          const remote = await apiRequest<PersistedGroupData>({
            path: '/api/v1/holdings',
            method: 'POST',
            data: {
              companyId: id,
              shares: targetShares,
            },
          });
          applyRemoteState(remote);
          refreshGroupSummary();
          setCatalogCapWarning(null);
          setOnboardingDismissed(false);
          setOpenSheetId(null);
          setHomeMode('map');
          setActiveTabState('home');
          triggerUnbox(id);
          return true;
        } catch (err) {
          if (err instanceof ApiError) {
            setCatalogCapWarning(err.message);
            return false;
          }
          // 网络异常则回退本地逻辑
        } finally {
          setPunchBusy(false);
        }
      }

      if (order.length >= MAX_ACTIVE_SLOTS) {
        setCatalogCapWarning(
          `展柜已达 ${MAX_ACTIVE_SLOTS} 个槽位上限，需先移除一家旧公司腾出展位，再使用新的打孔机会加入。`
        );
        return false;
      }
      if (remainingPunches <= 0) {
        setCatalogCapWarning(
          `当前打孔机会已用完（已打 ${punchHistory.length} / ${totalPunchCapacity} 孔，删旧不返孔）。¥${PACK_PRICE_CNY} 可再买 ${PACK_PUNCH_SIZE} 个卡槽 / 打孔机会。`
        );
        return false;
      }
      if (!order.includes(id)) {
        const now = new Date();
        setOrder((prev) => [...prev, id]);
        setHoldings((prev) => ({
          ...prev,
          [id]: targetShares,
        }));
        setPunchHistory((prev) => [
          ...prev,
          {
            companyId: id,
            code: c.code,
            name: c.name,
            date: now.toISOString().slice(0, 10),
            punchedAt: now.toISOString(),
            reason: opts?.reason?.trim() || undefined,
            active: true,
          },
        ]);
        setCatalogCapWarning(null);
        setOnboardingDismissed(false);
        setOpenSheetId(null);
        setHomeMode('map');
        setActiveTabState('home');
        triggerUnbox(id);
        return true;
      }
      return false;
    },
    [
      backendStatus,
      applyRemoteState,
      holdings,
      order,
      remainingPunches,
      punchHistory.length,
      totalPunchCapacity,
      triggerUnbox,
    ]
  );

  // 移除公司：展位空出，但打过的孔不可逆（不返还打孔次数）；
  // 若 undo=true 且处于 10 分钟宽限期内，则撤销该次手滑录入并退还该孔。
  const removeCompany = useCallback(
    async (id: CompanyId, opts?: { undo?: boolean }): Promise<boolean> => {
      const wantUndo = Boolean(opts?.undo);
      if (backendStatus === 'online') {
        setPunchBusy(true);
        try {
          const remote = await apiRequest<PersistedGroupData>({
            path: `/api/v1/holdings/${id}`,
            method: 'DELETE',
          });
          applyRemoteState(remote);
          refreshGroupSummary();
          setCatalogCapWarning(null);
          if (wantUndo && unboxId === id) {
            if (unboxTimerRef.current) clearTimeout(unboxTimerRef.current);
            setUnboxId(null);
            setUnboxPhase('idle');
          }
          triggerHaptic('medium');
          return true;
        } catch (err) {
          if (err instanceof ApiError) {
            setCatalogCapWarning(err.message);
            return false;
          }
        } finally {
          setPunchBusy(false);
        }
      }

      if (wantUndo) {
        const info = getActivePunchInfo(id);
        if (!info || !info.canUndo) {
          setCatalogCapWarning('已超过 10 分钟手滑撤销宽限期，该孔已正式落印定格。');
          return false;
        }
        setPunchHistory((prev) => {
          const next = [...prev];
          for (let i = next.length - 1; i >= 0; i--) {
            if (next[i].companyId === id && next[i].active) {
              next.splice(i, 1);
              break;
            }
          }
          return next;
        });
      } else {
        setPunchHistory((prev) => {
          const next = [...prev];
          for (let i = next.length - 1; i >= 0; i--) {
            if (next[i].companyId === id && next[i].active) {
              next[i] = { ...next[i], active: false };
              break;
            }
          }
          return next;
        });
      }

      setOrder((prev) => prev.filter((x) => x !== id));
      setHoldings((prev) => ({ ...prev, [id]: 0 }));
      setAwayMap((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      setCatalogCapWarning(null);
      if (wantUndo && unboxId === id) {
        if (unboxTimerRef.current) clearTimeout(unboxTimerRef.current);
        setUnboxId(null);
        setUnboxPhase('idle');
      }
      triggerHaptic('medium');
      return true;
    },
    [backendStatus, applyRemoteState, getActivePunchInfo, unboxId]
  );

  const stepShares = useCallback(
    (id: CompanyId, delta: number) => {
      const c = COMPANIES[id];
      const current = holdings[id] || c.stepShares;
      const nextVal = Math.max(Math.max(MIN_PUNCH_SHARES, c.stepShares), current + delta * c.stepShares);
      setHoldings((prev) => ({ ...prev, [id]: nextVal }));
      if (backendStatus === 'online') {
        apiRequest<PersistedGroupData>({
          path: `/api/v1/holdings/${id}/shares`,
          method: 'PATCH',
          data: { shares: nextVal },
        })
          .then(() => refreshGroupSummary())
          .catch(() => {});
      }
    },
    [holdings, backendStatus, refreshGroupSummary]
  );

  const setShares = useCallback((id: CompanyId, shares: number) => {
    setHoldings((prev) => ({ ...prev, [id]: shares }));
  }, []);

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

  const resetDemoData = useCallback(() => {
    clearPersistedState();
    setOnboardingDismissed(false);
    if (backendStatus === 'online') {
      apiRequest<PersistedGroupData>({ path: '/api/v1/dev/reset', method: 'POST' })
        .then((remote) => {
          applyRemoteState(remote);
          refreshGroupSummary();
        })
        .catch(() => {});
    }
    setOrder([...DEFAULT_IDS]);
    setHoldings(buildDefaultHoldings());
    setSignedChecks(new Set());
    setSignedBuybacks(new Set());
    setReadEvents(new Set());
    setPurchasedBatches(0);
    setPunchHistory(buildDefaultPunchHistory());
    setAwayMap(buildDefaultAwayMap());
    setPostcards(buildDefaultPostcards());
    setVaultSpent(0);
    setLifeBills(DEFAULT_LIFE_BILLS);
    setFeedbackSent(false);
    setCatalogCapWarning(null);
    setPokedId(null);
    setOpenSheetId(null);
    setActiveTabState('home');
  }, [backendStatus, applyRemoteState]);

  const enterOnboardingPreview = useCallback(async () => {
    setOnboardingDismissed(false);
    setOpenSheetId(null);
    setPokedId(null);
    setCatalogCapWarning(null);
    setActiveTabState('home');
    if (backendStatus === 'online') {
      try {
        const remote = await apiRequest<PersistedGroupData>({
          path: '/api/v1/dev/onboarding-empty',
          method: 'POST',
        });
        applyRemoteState(remote);
        refreshGroupSummary();
        return;
      } catch {
        // fallback to local
      }
    }
    setOrder([]);
    setHoldings(buildEmptyHoldings());
    setSignedChecks(new Set());
    setSignedBuybacks(new Set());
    setReadEvents(new Set());
    setPurchasedBatches(0);
    setPunchHistory([]);
    setAwayMap({});
    setPostcards([]);
    setVaultSpent(0);
    setLifeBills(DEFAULT_LIFE_BILLS);
  }, [backendStatus, applyRemoteState]);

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
    purchasedBatches,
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
    finishUnbox,
    resetDemoData,
    enterOnboardingPreview,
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
