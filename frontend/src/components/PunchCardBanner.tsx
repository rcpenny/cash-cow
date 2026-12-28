import React from 'react';
import { View, Text } from '@tarojs/components';
import { MAX_ACTIVE_SLOTS, useGroupStore } from '@/store/GroupContext';

/**
 * 20 孔投资打孔卡完整矩阵（在总账页点击右上角鼠尾草绿 20 SLOTS 积木卡时于底部抽屉展开）
 */
export const PunchCardBanner: React.FC = () => {
  const {
    punchHistory,
    remainingPunches,
    openSheet,
    openBuybackCatalog,
    closeSheet,
  } = useGroupStore();

  const nextHoleIdx = punchHistory.length < MAX_ACTIVE_SLOTS ? punchHistory.length : -1;

  return (
    <View className='punch-sheet'>
      <View className='sheet-header'>
        <View>
          <Text className='sheet-kicker'>20-HOLE PUNCH CARD</Text>
          <Text className='sheet-title'>20 孔投资打孔卡</Text>
          <Text className='sheet-sub'>
            已打 {punchHistory.length} / {MAX_ACTIVE_SLOTS} 孔 · 余 {remainingPunches} 孔待播种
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
          const isNext = idx === nextHoleIdx;

          if (rec) {
            return (
              <View
                key={numLabel}
                className={`punch-cell ${rec.active ? 'is-active' : 'is-retired'}`}
                onClick={() =>
                  rec.active ? openSheet(rec.companyId) : openBuybackCatalog(rec.companyId)
                }
              >
                <View className='punch-cell-top'>
                  <Text className='punch-cell-num'>{numLabel}</Text>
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
              className={`punch-cell is-open ${isNext ? 'is-next' : ''}`}
              onClick={() => openSheet('__company_catalog__')}
            >
              <View className='punch-cell-top'>
                <Text className='punch-cell-num'>{numLabel}</Text>
                <View className={`punch-hole-dot ${isNext ? 'is-next' : 'is-empty'}`} />
              </View>
              <Text className='punch-cell-name'>{isNext ? '待播种' : '+ 打孔'}</Text>
            </View>
          );
        })}
      </View>

      <View className='punch-sheet-note'>
        <Text>每收录一家新公司即永久占一孔；清仓后席位保留，日后买回不再消耗新孔。</Text>
      </View>
    </View>
  );
};
