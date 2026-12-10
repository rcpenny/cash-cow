import React from 'react';
import { View, Text } from '@tarojs/components';
import { ALL_CATALOG_IDS } from '@/domain/catalog';
import { fmtExact } from '@/domain/calculator';
import { useGroupStore } from '@/store/GroupContext';
import { ChinaAtlasMap } from '@/components/ChinaAtlasMap';
import { ToyFigure } from '@/components/ToyFigure';

export const AtlasView: React.FC = () => {
  const { order, list, openSheet } = useGroupStore();

  const provinces = new Set(list.map((c) => c.atlas.province));
  const totalEmployees = list.reduce((s, c) => s + c.employees, 0);

  return (
    <View className='view active'>
      <View className='atlas-stack'>
        <View className='atlas-header-card'>
          <View>
            <View className='hq-kicker'>REAL-ECONOMY ATLAS</View>
            <View className='hq-title'>我的实业版图</View>
          </View>
          <View className='atlas-add-pill' onClick={() => openSheet('__company_catalog__')}>
            ＋ 点亮新据点
          </View>
        </View>

        <View className='atlas-map-card'>
          <ChinaAtlasMap
            ownedIds={order}
            onOpenCompany={(id) => openSheet(id)}
            onOpenCatalog={() => openSheet('__company_catalog__')}
          />

          <View className='atlas-stats-bar'>
            <View className='atlas-stat'>
              <Text className='atlas-stat-small'>点亮省份</Text>
              <Text className='atlas-stat-strong'>{provinces.size} 个</Text>
            </View>
            <View className='stat-divider' />
            <View className='atlas-stat'>
              <Text className='atlas-stat-small'>名下据点</Text>
              <Text className='atlas-stat-strong'>
                {list.length} / {ALL_CATALOG_IDS.length} 处
              </Text>
            </View>
            <View className='stat-divider' />
            <View className='atlas-stat'>
              <Text className='atlas-stat-small'>为你开工员工</Text>
              <Text className='atlas-stat-strong'>{(totalEmployees / 10000).toFixed(1)} 万人</Text>
            </View>
          </View>
        </View>

        <View className='section-bar' style={{ margin: '4px 4px 10px' }}>
          <Text className='section-h2'>已点亮实业据点</Text>
          <Text className='section-meta'>点击直达实景巡视</Text>
        </View>

        <View className='atlas-city-list'>
          {list.length === 0 ? (
            <View className='callout-box' style={{ marginTop: 0 }}>
              还没有点亮任何实业据点，点击右上角添加公司吧。
            </View>
          ) : (
            list.map((c) => (
              <View className='atlas-city-card' key={c.id} onClick={() => openSheet(c.id)}>
                <View className='atlas-city-thumb'>
                  <ToyFigure id={c.id} showFx={false} />
                </View>
                <View className='atlas-city-info'>
                  <View className='atlas-city-top'>
                    <Text className='atlas-city-loc'>
                      📍 {c.atlas.province} · {c.atlas.city}
                    </Text>
                    <Text className='atlas-city-div'>{fmtExact(c.dividend)}</Text>
                  </View>
                  <View className='atlas-city-name'>
                    {c.alias}（{c.name}）
                  </View>
                  <View className='atlas-city-out'>
                    今年产出约 {Math.round(c.physicalVal).toLocaleString()} {c.physical.unitName}
                  </View>
                </View>
                <Text className='hq-letter-arrow'>›</Text>
              </View>
            ))
          )}
        </View>
      </View>
    </View>
  );
};
