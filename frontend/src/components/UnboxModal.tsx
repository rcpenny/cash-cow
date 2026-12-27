import React, { useEffect, useState } from 'react';
import { View, Text } from '@tarojs/components';
import { fmtExact } from '@/domain/calculator';
import { UNBOX_REGRET_MS, useGroupStore } from '@/store/GroupContext';
import { PixelCowIcon, resolvePixelCowSector } from './PixelCowIcon';
import { MacButton, MacDoubleRule, MacProgressBar } from './MacPrimitives';

export const UnboxModal: React.FC = () => {
  const {
    unboxId,
    unboxPhase,
    pendingPunch,
    holdings,
    getComputedCompany,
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
  const c = getComputedCompany(unboxId, displayShares);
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
          <View className='unbox-card mac-alert-frame shaking'>
            <View className='mac-alert-inner'>
              <View className='mac-alert-head'>
                <Text className='mac-alert-kicker'>PUNCH CONFIRM // 10S</Text>
                <Text className='mac-alert-timer'>{secLabel}</Text>
              </View>
              <MacDoubleRule className='mac-alert-rule' />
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
              <MacProgressBar percent={pct} className='unbox-mac-progress' />
              <View className='unbox-regret-actions'>
                <MacButton
                  variant='secondary'
                  disabled={punchBusy}
                  onClick={() => cancelPendingPunch()}
                >
                  <Text>{punchBusy ? '落孔中…' : `反悔撤回 (${secLabel})`}</Text>
                </MacButton>
                <MacButton
                  variant='default'
                  disabled={punchBusy}
                  onClick={() => revealUnboxNow()}
                >
                  <Text>立刻落孔 ▸</Text>
                </MacButton>
              </View>
            </View>
          </View>
        ) : (
          <View className='unbox-card mac-alert-frame revealed'>
            <View className='mac-alert-inner'>
              <View className='unbox-confetti'>
                {Array.from({ length: 12 }).map((_, i) => (
                  <View className='confetti-piece' key={i} />
                ))}
              </View>
              <View className='mac-alert-head'>
                <Text className='mac-alert-kicker'>NEW SUBSIDIARY // PUNCHED</Text>
                <Text className='mac-alert-timer'>{c.code}</Text>
              </View>
              <MacDoubleRule className='mac-alert-rule' />
              <View className='unbox-toy-hero'>
                <PixelCowIcon
                  companyId={c.id}
                  sector={resolvePixelCowSector(c.sector, c.physical.type)}
                  size={76}
                />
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
              <MacButton variant='default' block onClick={finishUnbox}>
                <Text>放进我的展柜 ▸</Text>
              </MacButton>
            </View>
          </View>
        )}
      </View>
    </View>
  );
};
