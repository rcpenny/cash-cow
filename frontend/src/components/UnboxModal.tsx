import React, { useEffect, useState } from 'react';
import { View, Text } from '@tarojs/components';
import { fmtExact, formatOwnerOutputLine } from '@/domain/calculator';
import { UNBOX_REGRET_MS, useGroupStore } from '@/store/GroupContext';
import { PixelCowIcon, resolvePixelCowSector } from './PixelCowIcon';
import { MacButton, MacDoubleRule, MacProgressBar } from './MacPrimitives';

export const UnboxModal: React.FC = () => {
  const {
    unboxId,
    unboxPhase,
    pendingPunch,
    holdings,
    punchHistory,
    totalPunchCapacity,
    getActivePunchInfo,
    getComputedCompany,
    punchBusy,
    revealUnboxNow,
    cancelPendingPunch,
    finishUnbox,
    triggerExpandPunchCard,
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
  const sector = resolvePixelCowSector(c.sector, c.physical.type);
  const pct = Math.max(0, Math.min(100, (remainMs / UNBOX_REGRET_MS) * 100));
  const secLabel = `${(remainMs / 1000).toFixed(1)}s`;

  const activeInfo = getActivePunchInfo(unboxId);
  const holeNumber =
    unboxPhase === 'shaking'
      ? Math.min(totalPunchCapacity, punchHistory.length + 1)
      : activeInfo?.holeNumber ?? Math.max(1, punchHistory.length);
  const holeLabel = String(holeNumber).padStart(2, '0');
  const capLabel = String(totalPunchCapacity).padStart(2, '0');
  const dotCount = Math.min(20, Math.max(totalPunchCapacity, holeNumber));

  return (
    <View
      className='unbox-backdrop'
      onClick={(e) => {
        if (e.target === e.currentTarget && unboxPhase === 'revealed') {
          if (c.shares === 0) {
            triggerExpandPunchCard();
          }
          finishUnbox();
        }
      }}
    >
      <View className='unbox-stage'>
        {unboxPhase === 'shaking' ? (
          <View className='unbox-card mac-alert-frame'>
            <View className='mac-alert-inner'>
              <View className='mac-alert-head'>
                <Text className='mac-alert-kicker'>
                  PUNCH CONFIRM // HOLE {holeLabel}/{capLabel}
                </Text>
                <Text className='mac-alert-timer'>{secLabel}</Text>
              </View>
              <MacDoubleRule className='mac-alert-rule' />

              {/* 复古 20 孔打孔卡 + 钢印对准区 */}
              <View className='punch-ritual-card is-arming'>
                <View className='punch-ritual-card-head'>
                  <Text className='punch-ritual-brand'>OAKTREE · 20-HOLE CARD</Text>
                  <Text className='punch-ritual-slot'>NO.{holeLabel}</Text>
                </View>

                <View className='punch-die-stage'>
                  <View className='punch-die-ring'>
                    <View className='punch-die-cross-h' />
                    <View className='punch-die-cross-v' />
                    <View className='punch-die-icon-wrap'>
                      <PixelCowIcon companyId={c.id} sector={sector} size={46} />
                    </View>
                  </View>
                </View>

                <View className='punch-mini-holes'>
                  {Array.from({ length: dotCount }).map((_, idx) => {
                    const n = idx + 1;
                    const cls =
                      n < holeNumber
                        ? 'is-used'
                        : n === holeNumber
                          ? 'is-target'
                          : '';
                    return <View key={n} className={`punch-mini-hole ${cls}`} />;
                  })}
                </View>
              </View>

              <View className='unbox-title'>{c.name} · 落孔确认</View>
              <View className='unbox-sub'>
                冷静期 {secLabel} · 落孔后将永久占用第 {holeLabel} / {capLabel} 孔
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
              <View className='mac-alert-head'>
                <Text className='mac-alert-kicker'>
                  HOLE {holeLabel} / {capLabel} // PUNCHED
                </Text>
                <Text className='mac-alert-timer'>{c.code}</Text>
              </View>
              <MacDoubleRule className='mac-alert-rule' />

              {/* 落孔归档铭牌卡 + 朱红钢印戳 */}
              <View className='punch-ritual-card is-stamped'>
                <View className='punch-stamp-seal'>
                  <Text className='punch-stamp-seal-top'>PUNCHED</Text>
                  <Text className='punch-stamp-seal-num'>
                    #{holeLabel} / {capLabel}
                  </Text>
                </View>

                <View className='punch-reveal-well'>
                  <PixelCowIcon companyId={c.id} sector={sector} size={52} />
                </View>

                <View className='punch-mini-holes'>
                  {Array.from({ length: dotCount }).map((_, idx) => {
                    const n = idx + 1;
                    const cls =
                      n < holeNumber
                        ? 'is-used'
                        : n === holeNumber
                          ? 'is-stamped-now'
                          : '';
                    return <View key={n} className={`punch-mini-hole ${cls}`} />;
                  })}
                </View>
              </View>

              <View className='unbox-title'>{c.alias}</View>
              <View className='unbox-code-pill'>
                {c.name} · {c.code}
              </View>
              <View className='unbox-summary'>
                持有 <Text className='bold'>{c.shares} 股</Text> ·{' '}
                <Text className='bold'>{formatOwnerOutputLine(c)}</Text> · 预计年派息{' '}
                <Text className='bold'>{fmtExact(c.dividend)}</Text>
              </View>
              <MacButton
                variant='default'
                block
                onClick={() => {
                  if (c.shares === 0) {
                    triggerExpandPunchCard();
                  }
                  finishUnbox();
                }}
              >
                <Text>{c.shares === 0 ? '查看打孔卡 ▸' : '收入藏品 ▸'}</Text>
              </MacButton>
            </View>
          </View>
        )}
      </View>
    </View>
  );
};
