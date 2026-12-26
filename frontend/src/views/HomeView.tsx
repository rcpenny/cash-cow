import React from 'react';
import { View, Text } from '@tarojs/components';
import { fmtExact } from '@/domain/calculator';
import { useGroupStore } from '@/store/GroupContext';
import { CabinetGrid } from '@/components/CabinetGrid';
import { PunchCardBanner } from '@/components/PunchCardBanner';
import {
  PixelCowIcon,
  resolvePixelCowSector,
} from '@/components/PixelCowIcon';
import { MacSegmented } from '@/components/MacPrimitives';

const HOME_MODE_OPTIONS = [
  { value: 'map', label: '卡匣' },
  { value: 'list', label: '铭牌' },
] as const;

export const HomeView: React.FC = () => {
  const { list, homeMode, setHomeMode, openSheet } = useGroupStore();

  return (
    <View className='view active'>
      {/* 20 孔投资打孔卡（一体化 MacTerminal） */}
      <PunchCardBanner />

      {/* 藏品控制条：ASSET RACK // NN A-SHARES + 卡匣/铭牌切换 */}
      <View className='asset-rack-bar'>
        <Text className='asset-rack-kicker'>
          ASSET RACK // {String(list.length).padStart(2, '0')} A-SHARES
        </Text>
        <View className='asset-rack-controls'>
          <MacSegmented
            value={homeMode}
            options={HOME_MODE_OPTIONS}
            onChange={(mode) => setHomeMode(mode)}
          />
        </View>
      </View>

      {homeMode === 'map' ? (
        <CabinetGrid />
      ) : (
        <View className='cartridge-bay'>
          <View className='cartridge-plate-list'>
            {list.length === 0 ? (
              <View className='cartridge-empty'>
                <Text>&gt; EMPTY RACK · 展开上方打孔卡收录 A 股现金牛</Text>
              </View>
            ) : (
              list.map((c) => {
                const sectorKey = resolvePixelCowSector(c.sector, c.physical.type);
                const outputText =
                  c.physical.type === 'bank'
                    ? `归属贷款 ¥${Math.round(c.physicalVal).toLocaleString()}万 · 存款 ¥${Math.round(
                        (c.physical.depositsTotal || 0) * c.ratio
                      ).toLocaleString()}万`
                    : `今年产出约 ${Math.round(c.physicalVal).toLocaleString()} ${c.physical.unitName}`;

                return (
                  <View
                    className='cartridge cartridge-plate'
                    key={c.id}
                    onClick={() => openSheet(c.id)}
                  >
                    <View className='cartridge-plate-left'>
                      <View className='cartridge-icon-well'>
                        <PixelCowIcon companyId={c.id} sector={sectorKey} size={24} />
                      </View>
                      <View className='cartridge-plate-info'>
                        <View className='cartridge-plate-title-row'>
                          <Text className='cartridge-name'>{c.name}</Text>
                          <Text className='cartridge-code'>{c.code}</Text>
                        </View>
                        <Text className='cartridge-plate-desc'>{outputText}</Text>
                      </View>
                    </View>
                    <View className='cartridge-plate-right'>
                      <Text className='cartridge-plate-div'>{fmtExact(c.dividend)}</Text>
                      <Text className='cartridge-plate-shares'>
                        {c.shares.toLocaleString()}股
                      </Text>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        </View>
      )}
    </View>
  );
};
