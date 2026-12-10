import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { COMPANIES, DEFAULT_IDS } from '@/domain/catalog';
import { computeCompanyWithShares } from '@/domain/calculator';
import type {
  CompanyId,
  ComputedCompany,
  FeedFilter,
  HomeMode,
  PersistedGroupData,
  PunchRecord,
  SheetTarget,
  TabKey,
} from '@/domain/types';
import { triggerHaptic } from '@/platform/haptic';
import { loadPersistedState, savePersistedState, clearPersistedState } from '@/platform/storage';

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
  return DEFAULT_IDS.map((id) => ({
    companyId: id,
    code: COMPANIES[id].code,
    name: COMPANIES[id].name,
    date: '2025-01-01',
    active: true,
  }));
}

export const MAX_ACTIVE_SLOTS = 20;
export const FREE_PUNCH_SLOTS = 4;
export const PACK_PUNCH_SIZE = 4;
export const PACK_PRICE_CNY = 20;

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
  buyPunchPack: () => void;
  addCompany: (id: CompanyId) => void;
  removeCompany: (id: CompanyId) => void;
  stepShares: (id: CompanyId, delta: number) => void;
  setShares: (id: CompanyId, shares: number) => void;
  sendFeedback: () => void;
  revealUnboxNow: () => void;
  finishUnbox: () => void;
  resetDemoData: () => void;
}

const GroupContext = createContext<GroupContextValue | null>(null);

export const GroupProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useMemo(() => loadPersistedState<PersistedGroupData>(), []);

  const [order, setOrder] = useState<CompanyId[]>(() =>
    initial?.order?.length ? initial.order.filter((id) => id in COMPANIES) : [...DEFAULT_IDS]
  );
  const [holdings, setHoldings] = useState<Record<CompanyId, number>>(() => ({
    ...buildDefaultHoldings(),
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
    initial?.punchHistory?.length ? initial.punchHistory : buildDefaultPunchHistory()
  );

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

  // 自动持久化核心持仓、签收与打孔卡状态
  useEffect(() => {
    const payload: PersistedGroupData = {
      order,
      holdings,
      signedChecks: Array.from(signedChecks),
      signedBuybacks: Array.from(signedBuybacks),
      readEvents: Array.from(readEvents),
      purchasedBatches,
      punchHistory,
    };
    savePersistedState(payload);
  }, [order, holdings, signedChecks, signedBuybacks, readEvents, purchasedBatches, punchHistory]);

  const list = useMemo(
    () => order.map((id) => computeCompanyWithShares(id, holdings[id] || 0)),
    [order, holdings]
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

  const buyPunchPack = useCallback(() => {
    setPurchasedBatches((prev) => prev + 1);
    setCatalogCapWarning(null);
    triggerHaptic('medium');
  }, []);

  const triggerUnbox = useCallback((id: CompanyId) => {
    if (unboxTimerRef.current) clearTimeout(unboxTimerRef.current);
    setUnboxId(id);
    setUnboxPhase('shaking');
    triggerHaptic('medium');
    unboxTimerRef.current = setTimeout(() => {
      setUnboxPhase('revealed');
      triggerHaptic('heavy');
    }, 760);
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

  const addCompany = useCallback(
    (id: CompanyId) => {
      if (order.length >= MAX_ACTIVE_SLOTS) {
        setCatalogCapWarning(
          `展柜已达 ${MAX_ACTIVE_SLOTS} 个槽位上限，需先移除一家旧公司腾出展位，再使用新的打孔机会加入。`
        );
        return;
      }
      if (remainingPunches <= 0) {
        setCatalogCapWarning(
          `当前打孔机会已用完（已打 ${punchHistory.length} / ${totalPunchCapacity} 孔，删旧不返孔）。¥${PACK_PRICE_CNY} 可再买 ${PACK_PUNCH_SIZE} 个卡槽 / 打孔机会。`
        );
        return;
      }
      if (!order.includes(id)) {
        const c = COMPANIES[id];
        setOrder((prev) => [...prev, id]);
        setHoldings((prev) => ({
          ...prev,
          [id]: prev[id] || c.demoAddShares || c.defaultShares || c.stepShares,
        }));
        setPunchHistory((prev) => [
          ...prev,
          {
            companyId: id,
            code: c.code,
            name: c.name,
            date: '2026-12-11',
            active: true,
          },
        ]);
        setCatalogCapWarning(null);
        setOpenSheetId(null);
        setHomeMode('map');
        setActiveTabState('home');
        triggerUnbox(id);
      }
    },
    [order, remainingPunches, punchHistory.length, totalPunchCapacity, triggerUnbox]
  );

  // 移除公司：展位空出，但打过的孔不可逆（不返还打孔次数）
  const removeCompany = useCallback((id: CompanyId) => {
    setOrder((prev) => prev.filter((x) => x !== id));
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
    setCatalogCapWarning(null);
  }, []);

  const stepShares = useCallback((id: CompanyId, delta: number) => {
    const c = COMPANIES[id];
    setHoldings((prev) => {
      const nextVal = (prev[id] || 0) + delta * c.stepShares;
      if (nextVal <= 0) {
        setOrder((ord) => ord.filter((x) => x !== id));
        return { ...prev, [id]: 0 };
      }
      return { ...prev, [id]: nextVal };
    });
  }, []);

  const setShares = useCallback((id: CompanyId, shares: number) => {
    setHoldings((prev) => ({ ...prev, [id]: shares }));
  }, []);

  const sendFeedback = useCallback(() => {
    setFeedbackSent(true);
  }, []);

  const resetDemoData = useCallback(() => {
    clearPersistedState();
    setOrder([...DEFAULT_IDS]);
    setHoldings(buildDefaultHoldings());
    setSignedChecks(new Set());
    setSignedBuybacks(new Set());
    setReadEvents(new Set());
    setPurchasedBatches(0);
    setPunchHistory(buildDefaultPunchHistory());
    setFeedbackSent(false);
    setCatalogCapWarning(null);
    setPokedId(null);
    setActiveTabState('home');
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
    stepShares,
    setShares,
    sendFeedback,
    revealUnboxNow,
    finishUnbox,
    resetDemoData,
  };

  return <GroupContext.Provider value={value}>{children}</GroupContext.Provider>;
};

export function useGroupStore(): GroupContextValue {
  const ctx = useContext(GroupContext);
  if (!ctx) throw new Error('useGroupStore must be used inside GroupProvider');
  return ctx;
}
