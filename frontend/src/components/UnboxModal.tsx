import React from 'react';
import { View, Text } from '@tarojs/components';
import { computeCompanyWithShares, fmtExact } from '@/domain/calculator';
import { useGroupStore } from '@/store/GroupContext';
import { ToyFigure } from './ToyFigure';

export const UnboxModal: React.FC = () => {
  const { unboxId, unboxPhase, holdings, revealUnboxNow, finishUnbox } = useGroupStore();

  if (!unboxId || unboxPhase === 'idle') return null;

  const c = computeCompanyWithShares(unboxId, holdings[unboxId] || 0);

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
            <View className='unbox-kicker'>CASH COW BLIND BOX</View>
            <View className='unbox-box-wrap'>
              <View className='unbox-box'>
                <View className='unbox-box-lid' />
                <View className='unbox-box-body'>
                  <Text className='unbox-qmark'>?</Text>
                </View>
              </View>
            </View>
            <View className='unbox-title'>正在拆开新实业盲盒…</View>
            <View className='unbox-sub'>轻点盒身立即揭晓</View>
          </View>
        ) : (
          <View className='unbox-card revealed'>
            <View className='unbox-confetti'>
              {Array.from({ length: 12 }).map((_, i) => (
                <View className='confetti-piece' key={i} />
              ))}
            </View>
            <View className='unbox-badge'>NEW SUBSIDIARY · 入柜成功</View>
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
