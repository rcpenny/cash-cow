import React from 'react';
import { View, Text } from '@tarojs/components';
import { MAX_ACTIVE_SLOTS, useGroupStore } from '@/store/GroupContext';

/**
 * 物理二十孔投资打孔硬卡（巴菲特 20 孔敬畏感，无荧光橙催促点）
 */
export const PunchCardBanner: React.FC = () => {
  const {
    punchHistory,
    openSheet,
    openBuybackCatalog,
    closeSheet,
  } = useGroupStore();

  return (
    <View className='punch-sheet'>
      <View className='sheet-header'>
        <Text className='sheet-title'>二十孔投资打孔卡</Text>
        <View className='sheet-close-btn' onClick={closeSheet}>
          <Text>✕</Text>
        </View>
      </View>

      <View className='punch-sheet-note'>
        <Text>“如果一生只有一张 20 个孔的打孔卡，每做一次决定就打掉一个孔，你一定会想得非常清楚，而且这 20 次就足以让你非常富有。” —— 沃伦·巴菲特</Text>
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
                  <View className='punch-hole-dot is-on' />
                </View>
                <Text className='punch-cell-name'>{rec.name}</Text>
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
    </View>
  );
};
