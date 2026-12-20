import React from 'react';
import { View, Text } from '@tarojs/components';
import { fmtExact } from '@/domain/calculator';
import { useGroupStore } from '@/store/GroupContext';
import { CabinetGrid } from '@/components/CabinetGrid';
import { PunchCardBanner } from '@/components/PunchCardBanner';
import { ToyFigure } from '@/components/ToyFigure';

export const HomeView: React.FC = () => {
  const {
    list,
    homeMode,
    setHomeMode,
    openSheet,
    clearPoke,
  } = useGroupStore();

  return (
    <View
      className='view active'
      onClick={(e) => {
        const target = e.target as HTMLElement | null;
        if (!target?.closest?.('.shelf-cabinet')) clearPoke();
      }}
    >
      {/* 20 孔投资打孔卡（默认收起，点开展开完整打孔卡） */}
      <PunchCardBanner />

      {/* 我的公司展柜 / 列表切换 */}
      <View className='section-bar'>
        <Text className='section-h2'>我的公司展柜</Text>
        <View className='view-switch'>
          <View
            className={`switch-btn ${homeMode === 'map' ? 'active' : ''}`}
            onClick={() => setHomeMode('map')}
          >
            展柜
          </View>
          <View
            className={`switch-btn ${homeMode === 'list' ? 'active' : ''}`}
            onClick={() => setHomeMode('list')}
          >
            列表
          </View>
        </View>
      </View>

      {homeMode === 'map' ? (
        <CabinetGrid />
      ) : (
        <View className='subsidiary-list'>
          {list.map((c) => {
            const outputText =
              c.physical.type === 'bank'
                ? `放贷 ${Math.round(c.physicalVal).toLocaleString()} 万 · 吸储 ${Math.round(
                    (c.physical.depositsTotal || 0) * c.ratio
                  ).toLocaleString()} 万`
                : `今年产出约 ${Math.round(c.physicalVal).toLocaleString()} ${c.physical.unitName}`;

            return (
              <View className='sub-card' key={c.id} onClick={() => openSheet(c.id)}>
                <View className='sub-thumb'>
                  <ToyFigure id={c.id} showFx={false} />
                </View>
                <View className='sub-info'>
                  <View className='sub-head-row'>
                    <Text className='sub-alias'>{c.alias}</Text>
                    <Text className='sub-div'>{fmtExact(c.dividend)}</Text>
                  </View>
                  <View className='sub-output-line'>{outputText}</View>
                  <View className='sub-meta-row'>
                    <Text className='equity-chip'>每赚1亿归你 ¥{c.per100M.toFixed(1)}</Text>
                    <Text>
                      {c.name} · {c.shares.toLocaleString()}股 ›
                    </Text>
                  </View>
                </View>
              </View>
            );
          })}
          <View
            className='hq-feedback-btn'
            style={{ marginTop: '4px' }}
            onClick={() => openSheet('__company_catalog__')}
          >
            <Text>＋ 新增 / 管理藏品</Text>
            <Text>›</Text>
          </View>
        </View>
      )}
    </View>
  );
};
