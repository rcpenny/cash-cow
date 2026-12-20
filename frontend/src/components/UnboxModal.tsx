import React, { useEffect, useState } from 'react';
import { View, Text } from '@tarojs/components';
import { computeCompanyWithShares, fmtExact } from '@/domain/calculator';
import { UNBOX_REGRET_MS, useGroupStore } from '@/store/GroupContext';
import { ToyFigure } from './ToyFigure';

export const UnboxModal: React.FC = () => {
  const {
    unboxId,
    unboxPhase,
    pendingPunch,
    holdings,
    punchBusy,
    revealUnboxNow,
    cancelPendingPunch,
    finishUnbox,
  } = useGroupStore();

  const [remainMs, setRemainMs] = useState<number>(UNBOX_REGRET_MS);

  useEffect(() => {
    if (!unboxId || unboxPhase !== 'shaking') {
      setRemainMs(0);
      return;
    }
    const start = Date.now();
    setRemainMs(UNBOX_REGRET_MS);
    const timer = setInterval(() => {
      const left = Math.max(0, UNBOX_REGRET_MS - (Date.now() - start));
      setRemainMs(left);
      if (left <= 0) clearInterval(timer);
    }, 100);
    return () => clearInterval(timer);
  }, [unboxId, unboxPhase]);

  if (!unboxId || unboxPhase === 'idle') return null;

  const displayShares =
    unboxPhase === 'shaking' && pendingPunch?.id === unboxId
      ? pendingPunch.shares
      : holdings[unboxId] || 0;
  const c = computeCompanyWithShares(unboxId, displayShares);
  const pct = Math.max(0, Math.min(100, (remainMs / UNBOX_REGRET_MS) * 100));
  const secLabel = `${(remainMs / 1000).toFixed(1)}s`;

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
          <View className='unbox-card shaking'>
            <View className='unbox-kicker'>CASH COW BLIND BOX · 10S 冷静期</View>
            <View className='unbox-box-wrap'>
              <View className='unbox-box'>
                <View className='unbox-box-lid' />
                <View className='unbox-box-body'>
                  <Text className='unbox-qmark'>?</Text>
                </View>
              </View>
            </View>
            <View className='unbox-title'>{c.name} · 盲盒封存中</View>
            <View className='unbox-sub'>
              落印倒计时 {secLabel} · 倒计时结束自动落孔并揭晓公仔
            </View>
            <View className='unbox-regret-track'>
              <View className='unbox-regret-fill' style={{ width: `${pct}%` }} />
            </View>
            <View className='unbox-regret-actions'>
              <View
                className={`unbox-regret-undo ${punchBusy ? 'disabled' : ''}`}
                onClick={() => {
                  if (!punchBusy) cancelPendingPunch();
                }}
              >
                {punchBusy ? '落孔中…' : `↩️ 反悔撤回 (${secLabel})`}
              </View>
              <View
                className={`unbox-regret-skip ${punchBusy ? 'disabled' : ''}`}
                onClick={() => {
                  if (!punchBusy) revealUnboxNow();
                }}
              >
                立刻拆箱 ›
              </View>
            </View>
          </View>
        ) : (
          <View className='unbox-card revealed'>
            <View className='unbox-confetti'>
              {Array.from({ length: 12 }).map((_, i) => (
                <View className='confetti-piece' key={i} />
              ))}
            </View>
            <View className='unbox-badge'>NEW SUBSIDIARY · 已落印入柜</View>
            <View className='unbox-toy-hero'>
              <ToyFigure id={c.id} showFx={false} />
            </View>
            <View className='unbox-title'>{c.alias}</View>
            <View className='unbox-code-pill'>
              {c.name} · {c.code}
            </View>
            <View className='unbox-summary'>
              持有 <Text className='bold'>{c.shares.toLocaleString()} 股</Text> · 预计年产出约{' '}
              <Text className='bold'>
                {Math.round(c.physicalVal).toLocaleString()} {c.physical.unitName}
              </Text>
              ，年落袋 <Text className='bold'>{fmtExact(c.dividend)}</Text>
            </View>
            <View className='hq-cta-btn' onClick={finishUnbox}>
              放进我的展柜
            </View>
          </View>
        )}
      </View>
    </View>
  );
};
