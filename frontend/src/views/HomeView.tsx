import React from 'react';
import { View, Text } from '@tarojs/components';
import { fmtExact } from '@/domain/calculator';
import { useGroupStore } from '@/store/GroupContext';
import { CabinetGrid } from '@/components/CabinetGrid';
import { PunchCardBanner } from '@/components/PunchCardBanner';
import { ToyFigure } from '@/components/ToyFigure';
import { MacButton, MacDoubleRule, MacSegmented } from '@/components/MacPrimitives';

const HOME_MODE_OPTIONS = [
  { value: 'map', label: '展柜' },
  { value: 'list', label: '列表' },
] as const;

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
        if (!target?.closest?.('.gallery-stage')) clearPoke();
      }}
    >
      {/* 20 孔投资打孔卡（1984 无外框切角 Hollerith 票卡） */}
      <PunchCardBanner />

      {/* 我的藏品 / Snow White 凹槽分段切换 */}
      <View className='section-bar'>
        <Text className='section-h2'>我的藏品</Text>
        <MacSegmented
          value={homeMode}
          options={HOME_MODE_OPTIONS}
          onChange={(mode) => setHomeMode(mode)}
        />
      </View>

      {homeMode === 'map' ? (
        <CabinetGrid />
      ) : (
        <View className='subsidiary-list mac-finder-list'>
          <View className='mac-finder-head'>
            <Text>NAME // SHARES</Text>
            <Text>ANNUAL DIV</Text>
          </View>
          <MacDoubleRule className='mac-finder-rule' />
          {list.map((c) => {
            const outputText =
              c.physical.type === 'bank'
                ? `放贷 ${Math.round(c.physicalVal).toLocaleString()} 万 · 吸储 ${Math.round(
                    (c.physical.depositsTotal || 0) * c.ratio
                  ).toLocaleString()} 万`
                : `今年产出约 ${Math.round(c.physicalVal).toLocaleString()} ${c.physical.unitName}`;

            return (
              <View className='sub-card mac-finder-row' key={c.id} onClick={() => openSheet(c.id)}>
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
                      {c.name} · {c.shares.toLocaleString()}股 ▸
                    </Text>
                  </View>
                </View>
              </View>
            );
          })}
          <View style={{ marginTop: '14px' }}>
            <MacButton
              variant='secondary'
              block
              className='mac-list-manage-btn'
              onClick={() => openSheet('__company_catalog__')}
            >
              <Text>＋ 新增 / 管理藏品</Text>
              <Text className='mac-cta-arrow'>▸</Text>
            </MacButton>
          </View>
        </View>
      )}
    </View>
  );
};
