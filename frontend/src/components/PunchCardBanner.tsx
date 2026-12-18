import React, { useState } from 'react';
import { View, Text } from '@tarojs/components';
import {
  MAX_ACTIVE_SLOTS,
  PACK_PRICE_CNY,
  PACK_PUNCH_SIZE,
  useGroupStore,
} from '@/store/GroupContext';
import { PuncherIcon } from './PuncherIcon';
import { PunchCompanyIcon } from './PunchCompanyIcon';

export const PunchCardBanner: React.FC = () => {
  const {
    punchHistory,
    totalPunchCapacity,
    remainingPunches,
    buyPunchPack,
    enterOnboardingPreview,
    openSheet,
  } = useGroupStore();

  const [expanded, setExpanded] = useState(false);
  const punchSlotsToShow = Math.max(MAX_ACTIVE_SLOTS, totalPunchCapacity);

  return (
    <View className={`punch-banner-card ${expanded ? 'expanded' : 'collapsed'}`}>
      <View
        className='punch-banner-header'
        onClick={() => setExpanded((v) => !v)}
      >
        <View className='punch-banner-left'>
          <PuncherIcon size={36} active={expanded} />
          <View>
            <View className='punch-banner-title-row'>
              <Text className='punch-banner-title'>20 孔投资打孔卡</Text>
              <Text className={`punch-banner-pill ${remainingPunches > 0 ? 'has-left' : ''}`}>
                已打 {punchHistory.length} / {MAX_ACTIVE_SLOTS} 孔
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

      {expanded && (
        <View className='punch-banner-body'>
          <View className='punch-card-paper'>
            <View className='punch-card-paper-head'>
              <Text className='punch-paper-serial'>NO. 0001 · 已解锁 {totalPunchCapacity}/{MAX_ACTIVE_SLOTS}</Text>
              <Text className='punch-paper-left'>可打 {remainingPunches} 孔</Text>
            </View>
            <View className='punch-grid'>
              {Array.from({ length: punchSlotsToShow }).map((_, idx) => {
                const rec = punchHistory[idx];
                const numLabel = String(idx + 1).padStart(2, '0');
                if (rec) {
                  return (
                    <View
                      className={`punch-cell ${rec.active ? 'punched' : 'punched-retired'}`}
                      key={idx}
                    >
                      <View className='punch-hole'>
                        <PunchCompanyIcon
                          id={rec.companyId}
                          size={34}
                          retired={!rec.active}
                        />
                      </View>
                      <Text className='punch-cell-label'>
                        {rec.active ? rec.name : `${rec.name}·已移出`}
                      </Text>
                    </View>
                  );
                }
                if (idx < totalPunchCapacity) {
                  return (
                    <View className='punch-cell available' key={idx}>
                      <View className='punch-hole'>
                        <Text className='punch-num'>{numLabel}</Text>
                      </View>
                      <Text className='punch-cell-label'>可打孔</Text>
                    </View>
                  );
                }
                return (
                  <View className='punch-cell locked' key={idx}>
                    <View className='punch-hole'>
                      <Text className='punch-num'>{numLabel}</Text>
                    </View>
                    <Text className='punch-cell-label'>待解锁</Text>
                  </View>
                );
              })}
            </View>
          </View>

          <View className='hq-value-note'>
            基础免费 <Text className='bold'>4 个卡槽</Text>，每{' '}
            <Text className='bold'>¥{PACK_PRICE_CNY} 一次性买 {PACK_PUNCH_SIZE} 个卡槽</Text>
            （展柜最多 {MAX_ACTIVE_SLOTS} 槽）。已有公司<Text className='bold'>加仓/复投不耗孔</Text>
            ；但打过的孔不可逆，删旧换新需消耗新的打孔机会。
          </View>

          <View className='hq-cta-btn' onClick={() => buyPunchPack()}>
            {totalPunchCapacity < MAX_ACTIVE_SLOTS
              ? `¥${PACK_PRICE_CNY} 购买 ${PACK_PUNCH_SIZE} 个卡槽（${totalPunchCapacity} → ${Math.min(
                  MAX_ACTIVE_SLOTS,
                  totalPunchCapacity + PACK_PUNCH_SIZE
                )} 槽 · 演示）`
              : `¥${PACK_PRICE_CNY} 补充 ${PACK_PUNCH_SIZE} 次打孔机会（演示）`}
          </View>

          <View
            className='punch-fund-link'
            onClick={() => openSheet('__about_fund__')}
          >
            支持资金将透明汇入 CASH COW 运营基金 ›
          </View>

          <View
            className='hq-feedback-btn'
            style={{ marginTop: '10px' }}
            onClick={() => enterOnboardingPreview()}
          >
            <Text>✨ 预览「0 持仓首次打下第 1 孔」冷启动引导</Text>
            <Text>›</Text>
          </View>
        </View>
      )}
    </View>
  );
};
