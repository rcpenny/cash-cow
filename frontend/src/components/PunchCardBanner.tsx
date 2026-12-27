import React, { useEffect, useState } from 'react';
import { View, Text } from '@tarojs/components';
import { MAX_ACTIVE_SLOTS, useGroupStore } from '@/store/GroupContext';
import { MacTerminal } from './MacPrimitives';

export const PunchCardBanner: React.FC = () => {
  const {
    punchHistory,
    remainingPunches,
    punchCardExpandTick,
    openSheet,
    openBuybackCatalog,
  } = useGroupStore();

  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (punchCardExpandTick > 0) {
      setExpanded(true);
    }
  }, [punchCardExpandTick]);

  return (
    <View className={`punch-banner-card ${expanded ? 'expanded' : 'collapsed'}`}>
      <MacTerminal
        title='20 孔投资打孔卡'
        badge={`${String(punchHistory.length).padStart(2, '0')} / ${MAX_ACTIVE_SLOTS}`}
        ventsCount={20}
        className={`punch-crt-terminal ${expanded ? 'is-expanded' : 'is-compact'}`}
      >
        {/* 始终常驻在 CRT 屏内的 20 孔微刻度 + 收拉控制行 */}
        <View
          className='punch-crt-bar'
          onClick={() => setExpanded((v) => !v)}
        >
          <View className='punch-crt-pips-wrap'>
            <View className='punch-crt-pips-row'>
              {Array.from({ length: MAX_ACTIVE_SLOTS }).map((_, idx) => {
                const rec = punchHistory[idx];
                const stateCls = rec
                  ? rec.active
                    ? 'punched'
                    : 'retired'
                  : 'avail';
                const groupGap = idx > 0 && idx % 4 === 0 ? 'has-gap' : '';
                return <View key={idx} className={`punch-crt-pip ${stateCls} ${groupGap}`} />;
              })}
            </View>
            <Text className='punch-crt-meta-line'>
              &gt; 已打 {punchHistory.length}/{MAX_ACTIVE_SLOTS} · 余 {remainingPunches} 孔
            </Text>
          </View>

          <View className={`crt-cmd-btn punch-crt-toggle ${expanded ? 'is-active' : ''}`}>
            <Text>{expanded ? '收起 ▴' : '展开 ▾'}</Text>
          </View>
        </View>

        {/* 平滑收拉的 4×5 20 孔 CRT 矩阵抽屉 */}
        <View className={`punch-crt-drawer ${expanded ? 'is-open' : ''}`}>
          <View className='punch-crt-drawer-inner'>
            <View className='punch-slot-grid'>
              {Array.from({ length: MAX_ACTIVE_SLOTS }).map((_, idx) => {
                const rec = punchHistory[idx];
                const numLabel = String(idx + 1).padStart(2, '0');
                if (rec) {
                  return (
                    <View
                      className={`punch-slot-cell ${rec.active ? 'is-punched' : 'is-retired'}`}
                      key={numLabel}
                      onClick={() =>
                        rec.active ? openSheet(rec.companyId) : openBuybackCatalog(rec.companyId)
                      }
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
                    key={numLabel}
                    onClick={() => openSheet('__company_catalog__')}
                  >
                    <View className='punch-slot-top'>
                      <Text className='punch-slot-num'>{numLabel}</Text>
                      <View className='punch-real-hole is-unpunched' />
                    </View>
                    <Text className='punch-slot-name'>+ 打孔</Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      </MacTerminal>
    </View>
  );
};
