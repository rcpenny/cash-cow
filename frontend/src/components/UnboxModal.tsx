import React, { useEffect, useRef, useState } from 'react';
import { View, Text } from '@tarojs/components';
import { computeCompanyWithShares } from '@/domain/calculator';
import {
  UNDO_WINDOW_SECONDS,
  formatUndoCompact,
  getActivePunchRecord,
  getUndoRemainingMs,
} from '@/domain/punchCard';
import { useGroupStore } from '@/store/GroupContext';
import { triggerHaptic } from '@/platform/haptic';
import { ToyFigure } from './ToyFigure';

const SealedMysteryBox: React.FC = () => (
  <View className='unbox-box-wrap'>
    <View className='unbox-box'>
      <View className='unbox-box-lid'>
        <View className='unbox-lid-ribbon' />
      </View>
      <View className='unbox-box-body'>
        <View className='unbox-body-ribbon' />
        <View className='unbox-wax-seal'>
          <Text className='unbox-qmark'>?</Text>
        </View>
      </View>
    </View>
  </View>
);

export const UnboxModal: React.FC = () => {
  const {
    unboxId,
    unboxPhase,
    holdings,
    punchHistory,
    punchBusy,
    finishUnbox,
    removeCompany,
  } = useGroupStore();

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const prevSealedRef = useRef<boolean>(true);

  useEffect(() => {
    if (!unboxId || unboxPhase === 'idle') {
      prevSealedRef.current = true;
      return;
    }
    setNowMs(Date.now());
    const timer = setInterval(() => setNowMs(Date.now()), 100);
    return () => clearInterval(timer);
  }, [unboxId, unboxPhase]);

  const activeRec = unboxId ? getActivePunchRecord(punchHistory, unboxId) : undefined;
  const totalMs = UNDO_WINDOW_SECONDS * 1000;
  const remainingMs = unboxId ? Math.min(totalMs, getUndoRemainingMs(activeRec, nowMs)) : 0;
  const isSealed = remainingMs > 0;

  // 倒计时归零瞬间触发重触感开盒反馈
  useEffect(() => {
    if (unboxId && prevSealedRef.current && !isSealed) {
      triggerHaptic('heavy');
    }
    prevSealedRef.current = isSealed;
  }, [unboxId, isSealed]);

  if (!unboxId || unboxPhase === 'idle') return null;

  const c = computeCompanyWithShares(unboxId, holdings[unboxId] || 0);
  const pct = Math.max(0, Math.min(100, (remainingMs / totalMs) * 100));

  return (
    <View
      className='unbox-backdrop'
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSealed) {
          finishUnbox();
        }
      }}
    >
      <View className='unbox-stage'>
        {isSealed ? (
          /* Phase 1：10 秒等待封存期 —— 盲盒严格密封，绝不剧透公仔 */
          <View className='unbox-card sealed-waiting'>
            {activeRec && (
              <View className='unbox-badge'>
                HOLE #{String(activeRec.holeIndex).padStart(2, '0')}
              </View>
            )}
            <SealedMysteryBox />
            <View className='unbox-title'>{c.name}</View>
            <View className='unbox-code-pill'>
              {c.code} · {c.shares.toLocaleString()} 股
            </View>

            <View className='unbox-countdown-box active'>
              <View className='unbox-countdown-meta'>
                <Text className='unbox-countdown-status'>
                  落印封存中 · 剩余 {formatUndoCompact(remainingMs)}
                </Text>
              </View>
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
            </View>
          </View>
        ) : (
          /* Phase 2：10 秒归零落印定格 —— 自动炸开盲盒，揭晓 3D 公仔惊喜 */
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
            <View className='unbox-countdown-box sealed'>
              <View className='unbox-sealed-badge'>✓ 已永久落印定格</View>
            </View>
            <View className='hq-cta-btn' onClick={finishUnbox}>
              收下
            </View>
          </View>
        )}
      </View>
    </View>
  );
};
