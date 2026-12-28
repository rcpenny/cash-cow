import React, { useMemo } from 'react';
import { View, Text, Image } from '@tarojs/components';
import type { ComputedCompany } from '@/domain/types';
import { formatOwnerOutputLine } from '@/domain/calculator';
import { useGroupStore } from '@/store/GroupContext';
import { PixelCowIcon, resolvePixelCowSector } from '@/components/PixelCowIcon';
import oaktreeEmblem from '@/assets/oaktree-club-emblem.png';

function formatCumulativeOutput(c: ComputedCompany, holdingDays: number): string {
  const factor = Math.max(1, holdingDays) / 365;
  const est = c.physicalVal * factor;
  if (c.physical.type === 'bank') {
    const val = Math.round(est).toLocaleString();
    return c.id === 'pingan' ? `累计承保约 ¥${val}万` : `累计投放约 ¥${val}万`;
  }
  const rounded = est >= 10 ? Math.round(est).toLocaleString() : est.toFixed(1);
  return `入驻累计约 ${rounded} ${c.physical.shortUnit}`;
}

export const WarehouseView: React.FC = () => {
  const { list, groupSummary, openSheet } = useGroupStore();
  const holdingDays = groupSummary?.holdingDays || 1;

  const activeHoldings = useMemo(
    () => [...list].filter((c) => c.shares > 0).sort((a, b) => b.dividend - a.dividend),
    [list]
  );

  return (
    <View className='bento-page'>
      <View className='wh-hero'>
        <View className='wh-hero-top'>
          <View>
            <Text className='mono-xs wh-kicker'>WAREHOUSE // REAL OUTPUT</Text>
            <Text className='wh-title'>实业入库清点单</Text>
          </View>
          <View className='wh-days-pill'>
            <Text>第 {holdingDays} 天</Text>
          </View>
        </View>
        <Text className='wh-desc'>
          按持股比例穿透名下 {activeHoldings.length} 家在岗实业的真实年产出，并按入驻天数估算累计入库。
        </Text>
      </View>

      {activeHoldings.length === 0 ? (
        <View className='tl-empty-card'>
          <Image className='tl-empty-emblem' src={oaktreeEmblem} mode='aspectFit' />
          <Text className='tl-empty-title'>仓库暂未入库</Text>
          <Text className='tl-empty-sub'>打孔收录并填入持股数后，这里将实时清点名下实业产出。</Text>
          <View
            className='bento-btn is-dark'
            style={{ marginTop: '14px' }}
            onClick={() => openSheet('__company_catalog__')}
          >
            <Text>+ 打孔收录新实业</Text>
          </View>
        </View>
      ) : (
        <View className='wh-grid'>
          {activeHoldings.map((c) => {
            const sectorKey = resolvePixelCowSector(c.sector, c.physical.type);
            return (
              <View
                key={c.id}
                className='wh-card'
                onClick={() => openSheet(c.id)}
              >
                <View className='wh-card-head'>
                  <View className='co-icon-box'>
                    <PixelCowIcon companyId={c.id} sector={sectorKey} size={34} />
                  </View>
                  <View className='wh-card-title-col'>
                    <Text className='wh-card-name'>{c.name}</Text>
                    <Text className='wh-card-alias'>{c.alias || c.sector}</Text>
                  </View>
                  <Text className='co-sh'>{c.shares}股</Text>
                </View>

                <View className='wh-output-box'>
                  <Text className='wh-output-label'>年度归属产出</Text>
                  <Text className='wh-output-main'>{formatOwnerOutputLine(c)}</Text>
                </View>

                <View className='wh-card-foot'>
                  <Text className='wh-cum-text'>{formatCumulativeOutput(c, holdingDays)}</Text>
                  <Text className='wh-arrow'>档案 →</Text>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
};
