import React, { useState } from 'react';
import { View, Text } from '@tarojs/components';
import {
  MAX_ACTIVE_SLOTS,
  PACK_PRICE_CNY,
  PACK_PUNCH_SIZE,
  useGroupStore,
} from '@/store/GroupContext';
import { PuncherIcon } from './PuncherIcon';
import { MacButton, MacDoubleRule } from './MacPrimitives';

export const PunchCardBanner: React.FC = () => {
  const {
    punchHistory,
    totalPunchCapacity,
    remainingPunches,
    buyPunchPack,
    openSheet,
  } = useGroupStore();

  const [expanded, setExpanded] = useState(false);
  const unlockedSlots = Math.min(MAX_ACTIVE_SLOTS, Math.max(totalPunchCapacity, punchHistory.length));
  const lockedCount = Math.max(0, MAX_ACTIVE_SLOTS - unlockedSlots);

  return (
    <View className={`punch-banner-card ${expanded ? 'expanded' : 'collapsed'}`}>
      <View
        className='punch-banner-header'
        onClick={() => setExpanded((v) => !v)}
      >
        <View className='punch-banner-left'>
          <PuncherIcon size={28} active={expanded} />
          <View className='punch-banner-meta'>
            <View className='punch-banner-title-row'>
              <Text className='punch-banner-title'>20 孔投资打孔卡</Text>
              <Text className='punch-banner-count'>
                {String(punchHistory.length).padStart(2, '0')} / {MAX_ACTIVE_SLOTS}
              </Text>
            </View>
            <View className='punch-banner-mini-pips'>
              {Array.from({ length: MAX_ACTIVE_SLOTS }).map((_, idx) => {
                const rec = punchHistory[idx];
                const stateCls = rec
                  ? rec.active
                    ? 'punched'
                    : 'retired'
                  : idx < totalPunchCapacity
                  ? 'avail'
                  : 'locked';
                return <View key={idx} className={`punch-mini-pip ${stateCls}`} />;
              })}
            </View>
          </View>
        </View>

        <View className='punch-banner-toggle'>
          <Text>{expanded ? '收起' : '展开'}</Text>
          <Text className='punch-banner-chevron'>{expanded ? '▴' : '▾'}</Text>
        </View>
      </View>

      {!expanded && <MacDoubleRule className='punch-collapsed-rule' />}

      {expanded && (
        <View className='punch-banner-body'>
          <View className='punch-card-frame'>
            <View className='punch-card-paper'>
              <View className='punch-card-paper-head'>
                <Text className='punch-paper-serial'>
                  CARD NO. 0001 · 已解锁 {totalPunchCapacity}/{MAX_ACTIVE_SLOTS}
                </Text>
                <Text className='punch-paper-left'>余 {remainingPunches} 孔</Text>
              </View>
              <MacDoubleRule className='punch-card-double-rule' />

              {/* 已解锁槽位：精密切槽矩形票格 + 真实暗凹穿孔圆洞（告别 20 个大圆圈） */}
              <View className='punch-slot-grid'>
                {Array.from({ length: unlockedSlots }).map((_, idx) => {
                  const rec = punchHistory[idx];
                  const numLabel = String(idx + 1).padStart(2, '0');
                  if (rec) {
                    return (
                      <View
                        className={`punch-slot-cell ${rec.active ? 'is-punched' : 'is-retired'}`}
                        key={idx}
                        onClick={() => openSheet(rec.active ? rec.companyId : '__company_catalog__')}
                      >
                        <View className='punch-slot-top'>
                          <Text className='punch-slot-num'>{numLabel}</Text>
                          <View className={`punch-real-hole ${rec.active ? '' : 'is-retired'}`} />
                        </View>
                        <Text className='punch-slot-name'>
                          {rec.active ? rec.name : `${rec.name}·空`}
                        </Text>
                      </View>
                    );
                  }
                  return (
                    <View
                      className='punch-slot-cell is-avail'
                      key={idx}
                      onClick={() => openSheet('__company_catalog__')}
                    >
                      <View className='punch-slot-top'>
                        <Text className='punch-slot-num'>{numLabel}</Text>
                        <Text className='punch-slot-plus'>+</Text>
                      </View>
                      <Text className='punch-slot-name'>空槽</Text>
                    </View>
                  );
                })}
              </View>

              {/* 未解锁槽位：紧凑 6 列预印编号条（不再重复写 12 遍「待解锁」） */}
              {lockedCount > 0 && (
                <View className='punch-locked-strip'>
                  {Array.from({ length: lockedCount }).map((_, offset) => {
                    const numLabel = String(unlockedSlots + offset + 1).padStart(2, '0');
                    return (
                      <View className='punch-locked-num-cell' key={numLabel}>
                        <Text>{numLabel}</Text>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          </View>

          {totalPunchCapacity < MAX_ACTIVE_SLOTS && (
            <MacButton
              variant='default'
              block
              className='mac-punch-cta'
              onClick={() => buyPunchPack()}
            >
              <View className='mac-punch-cta-left'>
                <Text className='mac-cta-price'>¥{PACK_PRICE_CNY}</Text>
                <View className='mac-cta-divider' />
                <Text className='mac-cta-text'>
                  解锁 {PACK_PUNCH_SIZE} 个卡槽（{totalPunchCapacity} →{' '}
                  {Math.min(MAX_ACTIVE_SLOTS, totalPunchCapacity + PACK_PUNCH_SIZE)} · 演示）
                </Text>
              </View>
              <Text className='mac-cta-arrow'>▸</Text>
            </MacButton>
          )}

          <View className='punch-foot-bar'>
            <Text className='punch-foot-note'>
              免费 4 槽 · 打孔即永久席位，调股不耗孔
            </Text>
            <Text
              className='punch-fund-link'
              onClick={() => openSheet('__about_fund__')}
            >
              养活小奶牛 ▸
            </Text>
          </View>
        </View>
      )}
    </View>
  );
};
