import React from 'react';
import { View, Text } from '@tarojs/components';
import { MAX_ACTIVE_SLOTS, useGroupStore } from '@/store/GroupContext';

/**
 * 物理二十孔投资打孔硬卡（巴菲特 20 孔敬畏感，无荧光橙催促点）
 */
export const PunchCardBanner: React.FC = () => {
  const {
    punchHistory,
    remainingPunches,
    openSheet,
    openBuybackCatalog,
    closeSheet,
  } = useGroupStore();

  return (
    <View className='punch-sheet'>
      <View className='sheet-header'>
        <View>
          <Text className='sheet-kicker'>巴菲特二十孔原则</Text>
          <Text className='sheet-title'>二十孔投资打孔卡</Text>
          <Text className='sheet-sub'>
            已落 {punchHistory.length} / {MAX_ACTIVE_SLOTS} 孔 · 余 {remainingPunches} 孔慎用
          </Text>
        </View>
        <View className='sheet-close-btn' onClick={closeSheet}>
          <Text>✕</Text>
        </View>
      </View>

      <View className='punch-sheet-grid'>
        {Array.from({ length: MAX_ACTIVE_SLOTS }).map((_, idx) => {
          const rec = punchHistory[idx];
          const numLabel = String(idx + 1).padStart(2, '0');

          if (rec) {
            const yearLabel = rec.date ? rec.date.slice(0, 4) : '';
            return (
              <View
                key={numLabel}
                className={`punch-cell ${rec.active ? 'is-active' : 'is-retired'}`}
                onClick={() =>
                  rec.active ? openSheet(rec.companyId) : openBuybackCatalog(rec.companyId)
                }
              >
                <View className='punch-cell-top'>
                  <Text className='punch-cell-num'>{yearLabel || numLabel}</Text>
                  <View className={`punch-hole-dot ${rec.active ? 'is-on' : 'is-retired'}`} />
                </View>
                <Text className='punch-cell-name'>
                  {rec.active ? rec.name : `${rec.name}·空`}
                </Text>
              </View>
            );
          }

          return (
            <View
              key={numLabel}
              className='punch-cell is-open'
              onClick={() => openSheet('__company_catalog__')}
            >
              <View className='punch-cell-top'>
                <Text className='punch-cell-num'>{numLabel}</Text>
                <View className='punch-hole-dot is-empty' />
              </View>
              <Text className='punch-cell-empty'>未落孔</Text>
            </View>
          );
        })}
      </View>

      <View className='punch-sheet-note'>
        <Text>一生只需打好二十个孔。每收录一家新公司即永久占一孔；清仓后席位保留，日后买回不再消耗新孔。</Text>
      </View>
    </View>
  );
};
