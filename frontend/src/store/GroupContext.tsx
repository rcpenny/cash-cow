import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { COMPANIES } from '@/domain/catalog';
import { computeCompanyWithShares } from '@/domain/calculator';
import {
  FREE_PUNCH_SLOTS,
  MAX_ACTIVE_SLOTS,
  MAX_BUY_REASON_CHARS,
  MIN_PUNCH_SHARES,
  PACK_PRICE_CNY,
  PACK_PUNCH_SIZE,
  UNDO_WINDOW_SECONDS,
  computePunchCardSummary,
  getActivePunchRecord,
  isWithinUndoWindow,
  todayIsoDate,
} from '@/domain/punchCard';
import type {
  CompanyId,
  ComputedCompany,
  DeleteHoldingResponse,
  PersistedGroupData,
  PunchCardSummary,
  PunchHoldingResponse,
  PunchPackOrderResponse,
  PunchRecord,
  UpdateSharesResponse,
} from '@/domain/types';
import { triggerHaptic } from '@/platform/haptic';
import { apiRequest, isApiError } from '@/platform/request';
import { loadPersistedState, savePersistedState, clearPersistedState } from '@/platform/storage';

export { MAX_ACTIVE_SLOTS, FREE_PUNCH_SLOTS, PACK_PUNCH_SIZE, PACK_PRICE_CNY };

function buildZeroHoldings(): Record<CompanyId, number> {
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

export interface AddCompanyOptions {
  shares?: number;
  buyReason?: string;
}

export interface RemoveCompanyOptions {
  undo?: boolean;
}

export interface PunchErrorState {
  code?: string;
  message: string;
}

interface GroupContextValue {
  order: CompanyId[];
  holdings: Record<CompanyId, number>;
  list: ComputedCompany[];
  purchasedBatches: number;
  punchHistory: PunchRecord[];
  punchCard: PunchCardSummary;
  totalPunchCapacity: number;
  remainingPunches: number;
  punchBusy: boolean;
  punchError: PunchErrorState | null;
  showComposer: boolean;
  selectedHoleIdx: number | null;
  pendingRemoveId: CompanyId | null;
  showPackModal: boolean;
  unboxId: CompanyId | null;
  unboxPhase: 'idle' | 'shaking' | 'revealed';
  justAddedId: CompanyId | null;
  backendStatus: 'connecting' | 'online' | 'offline';

  openComposer: () => void;
  closeComposer: () => void;
  selectHole: (idx: number | null) => void;
  openPackModal: () => void;
  closePackModal: () => void;
  buyPunchPack: () => Promise<boolean>;
  addCompany: (id: CompanyId, opts?: AddCompanyOptions) => Promise<boolean>;
  requestRemoveCompany: (id: CompanyId) => void;
  cancelRemoveCompany: () => void;
  removeCompany: (id: CompanyId, opts?: RemoveCompanyOptions) => Promise<boolean>;
  stepShares: (id: CompanyId, delta: number) => void;
  previewShares: (id: CompanyId, shares: number) => void;
  setShares: (id: CompanyId, shares: number) => Promise<boolean>;
  clearPunchError: () => void;
  revealUnboxNow: () => void;
  finishUnbox: () => void;
  resetToEmpty: () => Promise<void>;
}

const GroupContext = createContext<GroupContextValue | null>(null);

export const GroupProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useMemo(() => loadPersistedState<PersistedGroupData>(), []);

  // 默认全新用户：0 持仓、0 已打孔、4 个免费可用槽位
  const [order, setOrder] = useState<CompanyId[]>(() =>
    initial && Array.isArray(initial.order)
      ? initial.order.filter((id) => id in COMPANIES)
      : []
  );
  const [holdings, setHoldings] = useState<Record<CompanyId, number>>(() => ({
    ...buildZeroHoldings(),
    ...(initial?.holdings || {}),
  }));
  const [purchasedBatches, setPurchasedBatches] = useState<number>(
    () => initial?.purchasedBatches ?? 0
  );
  const [punchHistory, setPunchHistory] = useState<PunchRecord[]>(() =>
    initial && Array.isArray(initial.punchHistory) ? initial.punchHistory : []
  );
  const [serverPunchCard, setServerPunchCard] = useState<PunchCardSummary | null>(
    () => initial?.punchCard || null
  );
  const [backendStatus, setBackendStatus] = useState<'connecting' | 'online' | 'offline'>('connecting');

  const localPunchCard = useMemo(
    () => computePunchCardSummary(order.length, punchHistory.length, purchasedBatches),
    [order.length, punchHistory.length, purchasedBatches]
  );

  const punchCard: PunchCardSummary = useMemo(() => {
    if (backendStatus === 'online' && serverPunchCard) {
      return serverPunchCard;
    }
    return localPunchCard;
  }, [backendStatus, serverPunchCard, localPunchCard]);

  const totalPunchCapacity = punchCard.totalPunchCapacity;
  const remainingPunches = punchCard.remainingPunches;

  const [punchBusy, setPunchBusy] = useState(false);
  const [punchError, setPunchError] = useState<PunchErrorState | null>(null);
  const [showComposer, setShowComposer] = useState(false);
  const [selectedHoleIdx, setSelectedHoleIdx] = useState<number | null>(null);
  const [pendingRemoveId, setPendingRemoveId] = useState<CompanyId | null>(null);
  const [showPackModal, setShowPackModal] = useState(false);

  const [unboxId, setUnboxId] = useState<CompanyId | null>(null);
  const [unboxPhase, setUnboxPhase] = useState<'idle' | 'shaking' | 'revealed'>('idle');
  const [justAddedId, setJustAddedId] = useState<CompanyId | null>(null);
  const unboxTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const applyAuthoritativeState = useCallback(
    (remote: PersistedGroupData, summary?: PunchCardSummary) => {
      const nextOrder = Array.isArray(remote.order)
        ? remote.order.filter((id) => id in COMPANIES)
        : [];
      setOrder(nextOrder);
      setHoldings({
        ...buildZeroHoldings(),
        ...(remote.holdings || {}),
      });
      if (typeof remote.purchasedBatches === 'number') {
        setPurchasedBatches(remote.purchasedBatches);
      }
      if (Array.isArray(remote.punchHistory)) {
        setPunchHistory(remote.punchHistory);
      }
      const nextSummary =
        summary ||
        remote.punchCard ||
        computePunchCardSummary(
          nextOrder.length,
          Array.isArray(remote.punchHistory) ? remote.punchHistory.length : 0,
          typeof remote.purchasedBatches === 'number' ? remote.purchasedBatches : 0
        );
      setServerPunchCard(nextSummary);
    },
    []
  );

  // 启动时从本地 Go 后端拉取权威状态（离线时自动回退本地缓存）
  useEffect(() => {
    let cancelled = false;
    apiRequest<PersistedGroupData>({ path: '/api/v1/bootstrap', method: 'GET' })
      .then((remote) => {
        if (cancelled) return;
        applyAuthoritativeState(remote, remote.punchCard);
        setBackendStatus('online');
      })
      .catch(() => {
        if (!cancelled) setBackendStatus('offline');
      });
    return () => {
      cancelled = true;
    };
  }, [applyAuthoritativeState]);

  // 本地缓存持久化（所有写操作均直连对应权威 REST 接口）
  useEffect(() => {
    const payload: PersistedGroupData = {
      order,
      holdings,
      purchasedBatches,
      punchHistory,
      punchCard,
    };
    savePersistedState(payload);
  }, [order, holdings, purchasedBatches, punchHistory, punchCard]);

  const list = useMemo(
    () => order.map((id) => computeCompanyWithShares(id, holdings[id] || 0)),
    [order, holdings]
  );

  const openComposer = useCallback(() => {
    setPunchError(null);
    if (order.length >= MAX_ACTIVE_SLOTS) {
      setPunchError({
        code: 'MAX_ACTIVE_SLOTS_REACHED',
        message: `展柜已达 ${MAX_ACTIVE_SLOTS} 个槽位上限，请先点击已打孔公司移出一家腾出展位。`,
      });
      return;
    }
    if (remainingPunches <= 0) {
      setShowPackModal(true);
      return;
    }
    setShowComposer(true);
  }, [order.length, remainingPunches]);

  const closeComposer = useCallback(() => {
    setShowComposer(false);
    setPunchError(null);
  }, []);

  const selectHole = useCallback((idx: number | null) => {
    setPunchError(null);
    setSelectedHoleIdx(idx);
  }, []);

  const openPackModal = useCallback(() => {
    setPunchError(null);
    setShowPackModal(true);
  }, []);

  const closePackModal = useCallback(() => {
    setShowPackModal(false);
    setPunchError(null);
  }, []);

  const clearPunchError = useCallback(() => {
    setPunchError(null);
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

  const buyPunchPack = useCallback(async (): Promise<boolean> => {
    setPunchError(null);
    if (punchCard.buyPackMode === 'not_needed') {
      setPunchError({
        code: 'PUNCHES_STILL_AVAILABLE',
        message: '当前仍有可用打孔机会，无需重复购买补孔包。',
      });
      return false;
    }

    if (backendStatus === 'online') {
      setPunchBusy(true);
      try {
        const res = await apiRequest<PunchPackOrderResponse>({
          path: '/api/v1/orders/punch-pack',
          method: 'POST',
          data: { batches: 1, mockPay: true },
        });
        if (res.state) {
          applyAuthoritativeState(res.state, res.punchCard);
        } else if (res.punchCard) {
          setServerPunchCard(res.punchCard);
          setPurchasedBatches(res.punchCard.purchasedBatches);
        }
        setShowPackModal(false);
        triggerHaptic('medium');
        return true;
      } catch (err) {
        if (isApiError(err)) {
          setPunchError({ code: err.code, message: err.message });
          return false;
        }
        setBackendStatus('offline');
      } finally {
        setPunchBusy(false);
      }
    }

    setPurchasedBatches((prev) => prev + 1);
    setServerPunchCard(null);
    setShowPackModal(false);
    triggerHaptic('medium');
    return true;
  }, [backendStatus, punchCard.buyPackMode, applyAuthoritativeState]);

  const addCompany = useCallback(
    async (id: CompanyId, opts?: AddCompanyOptions): Promise<boolean> => {
      setPunchError(null);
      const c = COMPANIES[id];
      const cleanReason = (opts?.buyReason || '').trim();
      if ([...cleanReason].length > MAX_BUY_REASON_CHARS) {
        setPunchError({
          code: 'BUY_REASON_TOO_LONG',
          message: `买入理由时间胶囊最多 ${MAX_BUY_REASON_CHARS} 字，请精简后再打孔。`,
        });
        return false;
      }

      const desiredShares = opts?.shares ? Math.round(opts.shares) : 0;
      if (desiredShares < MIN_PUNCH_SHARES) {
        setPunchError({
          code: 'INVALID_SHARES',
          message: `持股数至少为 ${MIN_PUNCH_SHARES} 股（1 手起）。`,
        });
        return false;
      }

      if (order.includes(id)) {
        setPunchError({
          code: 'ALREADY_IN_CABINET',
          message: `${c.name} 已在你的打孔卡中，直接调整股数不消耗打孔机会。`,
        });
        return false;
      }

      if (order.length >= MAX_ACTIVE_SLOTS) {
        setPunchError({
          code: 'MAX_ACTIVE_SLOTS_REACHED',
          message: `已达 ${MAX_ACTIVE_SLOTS} 个在柜槽位上限，请先移出一家旧公司腾出槽位。`,
        });
        return false;
      }

      if (remainingPunches <= 0) {
        setShowComposer(false);
        setShowPackModal(true);
        return false;
      }

      if (backendStatus === 'online') {
        setPunchBusy(true);
        try {
          const res = await apiRequest<PunchHoldingResponse>({
            path: '/api/v1/holdings/punch',
            method: 'POST',
            data: {
              companyId: id,
              shares: desiredShares,
              buyReason: cleanReason,
              code: c.code,
              name: c.name,
            },
          });
          applyAuthoritativeState(res.state, res.punchCard);
          setShowComposer(false);
          setSelectedHoleIdx(null);
          triggerUnbox(id);
          return true;
        } catch (err) {
          if (isApiError(err)) {
            if (err.code === 'NO_REMAINING_PUNCHES' || err.status === 402) {
              setShowComposer(false);
              setShowPackModal(true);
              return false;
            }
            setPunchError({ code: err.code, message: err.message });
            return false;
          }
          setBackendStatus('offline');
        } finally {
          setPunchBusy(false);
        }
      }

      // 离线本地等价逻辑（含 10 秒反悔截止时间与买入理由时间胶囊）
      const now = new Date();
      const undoDeadline = new Date(now.getTime() + UNDO_WINDOW_SECONDS * 1000).toISOString();
      setOrder((prev) => [...prev, id]);
      setHoldings((prev) => ({
        ...prev,
        [id]: desiredShares,
      }));
      setPunchHistory((prev) => [
        ...prev,
        {
          holeIndex: prev.length + 1,
          companyId: id,
          code: c.code,
          name: c.name,
          date: todayIsoDate(now),
          active: true,
          buyReason: cleanReason,
          punchedAt: now.toISOString(),
          undoDeadline,
        },
      ]);
      setServerPunchCard(null);
      setShowComposer(false);
      setSelectedHoleIdx(null);
      triggerUnbox(id);
      return true;
    },
    [order, remainingPunches, backendStatus, applyAuthoritativeState, triggerUnbox]
  );

  const requestRemoveCompany = useCallback((id: CompanyId) => {
    setPunchError(null);
    setSelectedHoleIdx(null);
    setPendingRemoveId(id);
  }, []);

  const cancelRemoveCompany = useCallback(() => {
    setPendingRemoveId(null);
  }, []);

  // 移出公司：支持 ?undo=true（10 秒内撤销并返还打孔）；超期常规移出永久留「已移出」印记且不返孔
  const removeCompany = useCallback(
    async (id: CompanyId, opts?: RemoveCompanyOptions): Promise<boolean> => {
      const undo = Boolean(opts?.undo);
      setPunchError(null);

      if (backendStatus === 'online') {
        setPunchBusy(true);
        try {
          const query = undo ? '?undo=true' : '';
          const res = await apiRequest<DeleteHoldingResponse>({
            path: `/api/v1/holdings/${id}${query}`,
            method: 'DELETE',
          });
          applyAuthoritativeState(res.state, res.punchCard);
          setPendingRemoveId(null);
          setSelectedHoleIdx(null);
          if (unboxId === id) {
            if (unboxTimerRef.current) clearTimeout(unboxTimerRef.current);
            setUnboxId(null);
            setUnboxPhase('idle');
          }
          triggerHaptic(undo ? 'medium' : 'light');
          return true;
        } catch (err) {
          if (isApiError(err)) {
            if (err.code === 'UNDO_WINDOW_EXPIRED') {
              setPunchError({
                code: err.code,
                message: '已超过 10 秒反悔宽限期，该孔已落印定格；如需移出请确认常规移出。',
              });
              setPendingRemoveId(id);
              return false;
            }
            setPunchError({ code: err.code, message: err.message });
            return false;
          }
          setBackendStatus('offline');
        } finally {
          setPunchBusy(false);
        }
      }

      const activeRec = getActivePunchRecord(punchHistory, id);
      const nowMs = Date.now();
      if (undo) {
        if (!isWithinUndoWindow(activeRec, nowMs)) {
          setPunchError({
            code: 'UNDO_WINDOW_EXPIRED',
            message: '已超过 10 秒反悔宽限期，该孔已落印定格；如需移出请确认常规移出。',
          });
          setPendingRemoveId(id);
          return false;
        }
        setOrder((prev) => prev.filter((x) => x !== id));
        setHoldings((prev) => ({ ...prev, [id]: 0 }));
        setPunchHistory((prev) => {
          const idx = prev.findIndex((r) => r === activeRec);
          if (idx === -1) return prev;
          const next = [...prev.slice(0, idx), ...prev.slice(idx + 1)];
          return next.map((rec, i) => ({ ...rec, holeIndex: i + 1 }));
        });
        setServerPunchCard(null);
        setPendingRemoveId(null);
        setSelectedHoleIdx(null);
        if (unboxId === id) {
          if (unboxTimerRef.current) clearTimeout(unboxTimerRef.current);
          setUnboxId(null);
          setUnboxPhase('idle');
        }
        triggerHaptic('medium');
        return true;
      }

      const removedAt = new Date().toISOString();
      setOrder((prev) => prev.filter((x) => x !== id));
      setHoldings((prev) => ({ ...prev, [id]: 0 }));
      setPunchHistory((prev) => {
        const next = [...prev];
        for (let i = next.length - 1; i >= 0; i--) {
          if (next[i].companyId === id && next[i].active) {
            next[i] = { ...next[i], active: false, removedAt, undoDeadline: '' };
            break;
          }
        }
        return next;
      });
      setServerPunchCard(null);
      setPendingRemoveId(null);
      setSelectedHoleIdx(null);
      if (unboxId === id) {
        if (unboxTimerRef.current) clearTimeout(unboxTimerRef.current);
        setUnboxId(null);
        setUnboxPhase('idle');
      }
      triggerHaptic('light');
      return true;
    },
    [backendStatus, punchHistory, unboxId, applyAuthoritativeState]
  );

  const previewShares = useCallback((id: CompanyId, shares: number) => {
    if (shares <= 0) return;
    setHoldings((prev) => ({ ...prev, [id]: Math.round(shares) }));
  }, []);

  const setShares = useCallback(
    async (id: CompanyId, shares: number): Promise<boolean> => {
      const nextVal = Math.round(shares);
      if (nextVal <= 0) {
        setSelectedHoleIdx(null);
        setPendingRemoveId(id);
        return false;
      }

      setHoldings((prev) => ({ ...prev, [id]: nextVal }));

      if (backendStatus === 'online') {
        try {
          const res = await apiRequest<UpdateSharesResponse>({
            path: `/api/v1/holdings/${id}/shares`,
            method: 'PATCH',
            data: { shares: nextVal, source: 'manual' },
          });
          applyAuthoritativeState(res.state, res.punchCard);
          return true;
        } catch (err) {
          if (isApiError(err)) {
            setPunchError({ code: err.code, message: err.message });
            return false;
          }
          setBackendStatus('offline');
        }
      }
      return true;
    },
    [backendStatus, applyAuthoritativeState]
  );

  const stepShares = useCallback(
    (id: CompanyId, delta: number) => {
      const c = COMPANIES[id];
      const current = holdings[id] || 0;
      const nextVal = current + delta * c.stepShares;
      if (nextVal <= 0) {
        setSelectedHoleIdx(null);
        setPendingRemoveId(id);
        return;
      }
      void setShares(id, nextVal);
    },
    [holdings, setShares]
  );

  const resetToEmpty = useCallback(async () => {
    clearPersistedState();
    setPunchError(null);
    setPendingRemoveId(null);
    setShowPackModal(false);
    setShowComposer(false);
    setSelectedHoleIdx(null);
    if (unboxTimerRef.current) clearTimeout(unboxTimerRef.current);
    setUnboxId(null);
    setUnboxPhase('idle');

    if (backendStatus === 'online') {
      try {
        const remote = await apiRequest<PersistedGroupData>({
          path: '/api/v1/dev/reset?mode=empty',
          method: 'POST',
        });
        applyAuthoritativeState(remote, remote.punchCard);
        triggerHaptic('light');
        return;
      } catch {
        setBackendStatus('offline');
      }
    }

    setOrder([]);
    setHoldings(buildZeroHoldings());
    setPurchasedBatches(0);
    setPunchHistory([]);
    setServerPunchCard(null);
    triggerHaptic('light');
  }, [backendStatus, applyAuthoritativeState]);

  const value: GroupContextValue = {
    order,
    holdings,
    list,
    purchasedBatches,
    punchHistory,
    punchCard,
    totalPunchCapacity,
    remainingPunches,
    punchBusy,
    punchError,
    showComposer,
    selectedHoleIdx,
    pendingRemoveId,
    showPackModal,
    unboxId,
    unboxPhase,
    justAddedId,
    backendStatus,
    openComposer,
    closeComposer,
    selectHole,
    openPackModal,
    closePackModal,
    buyPunchPack,
    addCompany,
    requestRemoveCompany,
    cancelRemoveCompany,
    removeCompany,
    stepShares,
    previewShares,
    setShares,
    clearPunchError,
    revealUnboxNow,
    finishUnbox,
    resetToEmpty,
  };

  return <GroupContext.Provider value={value}>{children}</GroupContext.Provider>;
};

export function useGroupStore(): GroupContextValue {
  const ctx = useContext(GroupContext);
  if (!ctx) throw new Error('useGroupStore must be used inside GroupProvider');
  return ctx;
}
