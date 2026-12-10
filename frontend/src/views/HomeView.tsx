import React from 'react';
import { View, Text, Image } from '@tarojs/components';
import { fmtExact } from '@/domain/calculator';
import { useGroupStore } from '@/store/GroupContext';
import emblemPng from '@/assets/cash-cow-emblem.png';
import { CabinetGrid } from '@/components/CabinetGrid';
import { ToyFigure } from '@/components/ToyFigure';

export const HomeView: React.FC = () => {
  const {
    list,
    noiseFiltered,
    homeMode,
    toggleNoiseFilter,
    setHomeMode,
    openSheet,
    clearPoke,
  } = useGroupStore();

  const totalDiv = list.reduce((s, c) => s + c.dividend, 0);
  const wineries = list.filter((c) => c.physical.type.startsWith('wine')).length;
  const banks = list.filter((c) => c.physical.type === 'bank').length;
  const others = list.length - wineries - banks;
  const thirdLabel = others === 1 && list.some((c) => c.id === 'midea') ? '家电科技' : '其他实业';

  return (
    <View
      className='view active'
      onClick={(e) => {
        const target = e.target as HTMLElement | null;
        if (!target?.closest?.('.shelf-cabinet')) clearPoke();
      }}
    >
      {/* Hero 资产卡片 */}
      <View className='hero-card'>
        <View className='hero-top-row'>
          <Text className='hero-label'>今年落袋</Text>
          <View
            className={`noise-pill ${noiseFiltered ? 'active' : ''}`}
            onClick={toggleNoiseFilter}
          >
            <View className='noise-dot' />
            <Text>{noiseFiltered ? '已屏蔽市场先生' : '市场先生报价中'}</Text>
          </View>
        </View>

        <View className='hero-main-split'>
          <View>
            <View className='hero-amount'>{fmtExact(totalDiv)}</View>
            <View className='hero-monthly'>平均每月自动入账 {fmtExact(totalDiv / 12)}</View>
          </View>
          <Image className='hero-mascot' src={emblemPng} mode='aspectFit' />
        </View>

        {!noiseFiltered && (
          <View className='noise-toast'>
            市场先生今天在门外喊价 -0.42%，但你酒厂里的 71 瓶飞天茅台和 28 台空调照常出货。
          </View>
        )}

        <View className='hero-stats-row'>
          <View className='hero-stat'>
            <Text className='stat-k'>旗下酒厂</Text>
            <Text className='stat-v'>{wineries} 座</Text>
          </View>
          <View className='stat-divider' />
          <View className='hero-stat'>
            <Text className='stat-k'>旗下银行</Text>
            <Text className='stat-v'>{banks} 家</Text>
          </View>
          <View className='stat-divider' />
          <View className='hero-stat'>
            <Text className='stat-k'>{thirdLabel}</Text>
            <Text className='stat-v'>{others} 家</Text>
          </View>
        </View>
      </View>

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
        </View>
      )}

      <View className='quiet-footer'>
        <View className='disclaimer-text'>
          数据均来自上市公司公开披露财报，本工具仅用于个人资产记录与可视化展示，与所涉上市公司无任何官方关联或合作。
        </View>
      </View>
    </View>
  );
};
