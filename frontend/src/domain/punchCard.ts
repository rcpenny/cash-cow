import type { BuyPackMode, CompanyId, PunchCardSummary, PunchRecord } from './types';

export const MAX_ACTIVE_SLOTS = 20;
export const FREE_PUNCH_SLOTS = 4;
export const PACK_PUNCH_SIZE = 4;
export const PACK_PRICE_CNY = 20;
export const UNDO_WINDOW_SECONDS = 10;
export const MAX_BUY_REASON_CHARS = 140;
export const MIN_PUNCH_SHARES = 100;

export function computePunchCardSummary(
  orderLength: number,
  punchHistoryLength: number,
  purchasedBatches: number
): PunchCardSummary {
  const safeBatches = Math.max(0, purchasedBatches);
  const totalPunchCapacity = FREE_PUNCH_SLOTS + safeBatches * PACK_PUNCH_SIZE;
  const cabinetSlotCap = Math.min(MAX_ACTIVE_SLOTS, totalPunchCapacity);
  const remainingPunches = Math.max(0, totalPunchCapacity - punchHistoryLength);
  let buyPackMode: BuyPackMode = 'expand';
  if (totalPunchCapacity < MAX_ACTIVE_SLOTS) {
    buyPackMode = 'expand';
  } else if (remainingPunches === 0) {
    buyPackMode = 'refill';
  } else {
    buyPackMode = 'not_needed';
  }
  return {
    maxActiveSlots: MAX_ACTIVE_SLOTS,
    freeSlots: FREE_PUNCH_SLOTS,
    packSize: PACK_PUNCH_SIZE,
    packPriceCny: PACK_PRICE_CNY,
    undoWindowSeconds: UNDO_WINDOW_SECONDS,
    activeCount: orderLength,
    totalPunchesUsed: punchHistoryLength,
    purchasedBatches: safeBatches,
    totalPunchCapacity,
    cabinetSlotCap,
    remainingPunches,
    needsOnboarding: orderLength === 0 && punchHistoryLength === 0,
    canBuyPack: buyPackMode !== 'not_needed',
    buyPackMode,
  };
}

export function getActivePunchRecord(
  punchHistory: PunchRecord[],
  companyId: CompanyId
): PunchRecord | undefined {
  for (let i = punchHistory.length - 1; i >= 0; i--) {
    if (punchHistory[i].companyId === companyId && punchHistory[i].active) {
      return punchHistory[i];
    }
  }
  return undefined;
}

export function getUndoRemainingMs(record: PunchRecord | undefined, nowMs: number): number {
  if (!record || !record.active || !record.undoDeadline) return 0;
  const deadlineMs = Date.parse(record.undoDeadline);
  if (Number.isNaN(deadlineMs)) return 0;
  return Math.max(0, deadlineMs - nowMs);
}

export function isWithinUndoWindow(record: PunchRecord | undefined, nowMs: number): boolean {
  return getUndoRemainingMs(record, nowMs) > 0;
}

export function formatUndoCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  return `${totalSec} 秒`;
}

export function formatUndoCompact(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  return `${totalSec}s`;
}

export function todayIsoDate(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function daysSinceDate(dateStr?: string, nowMs = Date.now()): number {
  if (!dateStr) return 1;
  const parsed = Date.parse(dateStr);
  if (Number.isNaN(parsed)) return 1;
  return Math.max(1, Math.floor((nowMs - parsed) / 86400000) + 1);
}
