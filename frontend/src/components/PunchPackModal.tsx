import React from 'react';
import { View, Text } from '@tarojs/components';
import {
  MAX_ACTIVE_SLOTS,
  PACK_PRICE_CNY,
  PACK_PUNCH_SIZE,
} from '@/domain/punchCard';
import { useGroupStore } from '@/store/GroupContext';

const SLOT_TIERS = [4, 8, 12, 16, 20];

export const PunchPackModal: React.FC = () => {
  const {
    showPackModal,
    punchCard,
    punchBusy,
    punchError,
    closePackModal,
    buyPunchPack,
  } = useGroupStore();

  if (!showPackModal) return null;

  const isExpand = punchCard.buyPackMode === 'expand';
  const isNotNeeded = punchCard.buyPackMode === 'not_needed';
  const currentCap = punchCard.totalPunchCapacity;
  const nextCabinetCap = Math.min(MAX_ACTIVE_SLOTS, currentCap + PACK_PUNCH_SIZE);

  return (
    <View
      className='punch-modal-backdrop'
      onClick={(e) => {
        if (e.target === e.currentTarget && !punchBusy) {
          closePackModal();
        }
      }}
    >
      <View className='punch-dialog-card pack-dialog-card'>
        <View className='punch-dialog-head'>
          <View className='punch-dialog-title'>
            {isExpand
              ? `扩容 ${PACK_PUNCH_SIZE} 个卡槽`
              : `补充 ${PACK_PUNCH_SIZE} 次打孔`}
          </View>
          <View className='sheet-close-btn' onClick={closePackModal}>
            ✕
          </View>
        </View>

        <View className='pack-tier-track'>
          {SLOT_TIERS.map((tier) => {
            const unlocked = punchCard.cabinetSlotCap >= tier;
            const isNext = isExpand && nextCabinetCap === tier;
            return (
              <View
                key={tier}
                className={`pack-tier-node ${unlocked ? 'unlocked' : ''} ${isNext ? 'next' : ''}`}
              >
                <View className='pack-tier-dot'>{tier}</View>
              </View>
            );
          })}
        </View>

        <View className='pack-price-box'>
          <View className='pack-price-row'>
            <Text className='pack-price-main'>¥{PACK_PRICE_CNY}</Text>
            <Text className='pack-no-sub-pill'>一次性买断 · 无续费</Text>
          </View>
          <View className='pack-rule-desc'>
            收入汇入 CASH COW 运营基金，靠股息维护产品。
          </View>
        </View>

        {punchError && (
          <View className='punch-error-banner'>{punchError.message}</View>
        )}

        <View className='punch-dialog-actions'>
          <View className='punch-btn-keep' onClick={closePackModal}>
            取消
          </View>
          <View
            className={`punch-btn-primary ${punchBusy || isNotNeeded ? 'disabled' : ''}`}
            onClick={() => {
              if (!punchBusy && !isNotNeeded) void buyPunchPack();
            }}
          >
            {punchBusy
              ? '处理中…'
              : `¥${PACK_PRICE_CNY} 买断 ${PACK_PUNCH_SIZE} 孔`}
          </View>
        </View>
      </View>
    </View>
  );
};
