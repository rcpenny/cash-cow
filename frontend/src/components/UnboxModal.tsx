import React, { useEffect, useState } from 'react';
import { View, Text } from '@tarojs/components';
import { computeCompanyWithShares } from '@/domain/calculator';
import {
  UNDO_WINDOW_SECONDS,
  formatUndoCompact,
  getActivePunchRecord,
  getUndoRemainingMs,
} from '@/domain/punchCard';
import { useGroupStore } from '@/store/GroupContext';
import { ToyFigure } from './ToyFigure';

export const UnboxModal: React.FC = () => {
  const {
    unboxId,
    unboxPhase,
    holdings,
    punchHistory,
    punchBusy,
    revealUnboxNow,
    finishUnbox,
    removeCompany,
  } = useGroupStore();

  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (!unboxId || unboxPhase === 'idle') return;
    setNowMs(Date.now());
    const timer = setInterval(() => setNowMs(Date.now()), 100);
    return () => clearInterval(timer);
  }, [unboxId, unboxPhase]);

  if (!unboxId || unboxPhase === 'idle') return null;

  const c = computeCompanyWithShares(unboxId, holdings[unboxId] || 0);
  const activeRec = getActivePunchRecord(punchHistory, unboxId);
  const totalMs = UNDO_WINDOW_SECONDS * 1000;
  const remainingMs = Math.min(totalMs, getUndoRemainingMs(activeRec, nowMs));
  const canUndo = remainingMs > 0;
  const pct = Math.max(0, Math.min(100, (remainingMs / totalMs) * 100));

  const renderCountdownSection = () => (
    <View className={`unbox-countdown-box ${canUndo ? 'active' : 'sealed'}`}>
      {canUndo ? (
        <>
          <View className='unbox-progress-track'>
            <View className='unbox-progress-fill' style={{ width: `${pct}%` }} />
          </View>
          <View
            className={`unbox-undo-btn ${punchBusy ? 'disabled' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              if (!punchBusy) void removeCompany(unboxId, { undo: true });
            }}
          >
            {punchBusy ? '撤回中…' : `撤回 (${formatUndoCompact(remainingMs)})`}
          </View>
        </>
      ) : (
        <View className='unbox-sealed-badge'>已定格</View>
      )}
    </View>
  );

  return (
    <View
      className='unbox-backdrop'
      onClick={(e) => {
        if (e.target === e.currentTarget && unboxPhase === 'revealed') {
          finishUnbox();
        }
      }}
    >
      <View className='unbox-stage'>
        {unboxPhase === 'shaking' ? (
          <View className='unbox-card shaking' onClick={revealUnboxNow}>
            <View className='unbox-box-wrap'>
              <View className='unbox-box'>
                <View className='unbox-box-lid' />
                <View className='unbox-box-body'>
                  <Text className='unbox-qmark'>?</Text>
                </View>
              </View>
            </View>
            <View className='unbox-title'>开盒中…</View>
            {renderCountdownSection()}
          </View>
        ) : (
          <View className='unbox-card revealed'>
            <View className='unbox-confetti'>
              {Array.from({ length: 12 }).map((_, i) => (
                <View className='confetti-piece' key={i} />
              ))}
            </View>
            {activeRec && (
              <View className='unbox-badge'>
                HOLE #{String(activeRec.holeIndex).padStart(2, '0')}
              </View>
            )}
            <View className='unbox-toy-hero'>
              <ToyFigure id={c.id} showFx={false} />
            </View>
            <View className='unbox-title'>{c.name}</View>
            <View className='unbox-code-pill'>
              {c.code} · {c.shares.toLocaleString()} 股
            </View>
            {renderCountdownSection()}
            <View className='hq-cta-btn' onClick={finishUnbox}>
              收下
            </View>
          </View>
        )}
      </View>
    </View>
  );
};
