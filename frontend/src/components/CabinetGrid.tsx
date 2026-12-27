import React from 'react';
import { View, Text } from '@tarojs/components';
import { useGroupStore } from '@/store/GroupContext';
import {
  PixelCowIcon,
  resolvePixelCowSector,
  SECTOR_LED_COLOR,
} from './PixelCowIcon';

export const CabinetGrid: React.FC = () => {
  const {
    list,
    punchHistory,
    justAddedId,
    remainingPunches,
    openSheet,
  } = useGroupStore();

  const isAtHardCap = remainingPunches === 0;
  const retiredCount = punchHistory.filter((p) => !p.active).length;
  const showAddSlot = !isAtHardCap || retiredCount > 0;

  if (list.length === 0) {
    return (
      <View className='cartridge-bay'>
        <View
          className='cartridge-add is-full-row'
          onClick={() => openSheet('__company_catalog__')}
        >
          <Text className='cartridge-add-plus'>+</Text>
          <Text className='cartridge-add-label'>
            {isAtHardCap && retiredCount > 0 ? '买回空仓公司' : '添加公司'}
          </Text>
          <Text className='cartridge-add-sub'>
            {isAtHardCap && retiredCount > 0
              ? `余 ${retiredCount} 个空仓 · 免新孔`
              : `余 ${remainingPunches} 孔`}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View className='cartridge-bay'>
      <View className='cartridge-grid'>
        {list.map((item, idx) => {
          const isNew = justAddedId === item.id;
          const sectorKey = resolvePixelCowSector(item.sector, item.physical.type);
          const ledColor = SECTOR_LED_COLOR[sectorKey];
          const slotNum = String(idx + 1).padStart(2, '0');

          return (
            <View
              key={item.id}
              data-cubby-id={item.id}
              className={`cartridge ${isNew ? 'just-added' : ''}`}
              onClick={() => openSheet(item.id)}
            >
              {/* 卡片顶部：槽号 + 防滑纹 + 状态 LED */}
              <View className='cartridge-top'>
                <Text className='cartridge-no'>NO.{slotNum}</Text>
                <View className='cartridge-grip' />
                <View className='cartridge-led' style={{ backgroundColor: ledColor }} />
              </View>

              {/* 卡片主体：公司徽标展示区 */}
              <View className='cartridge-stage'>
                <View className='cartridge-figure'>
                  <PixelCowIcon companyId={item.id} sector={sectorKey} size={56} />
                </View>
                <View className='cartridge-pedestal' />
              </View>

              {/* 藏品铭牌：公司名 + 专属实业称号 */}
              <View className='cartridge-caption'>
                <Text className='cartridge-name'>{item.name}</Text>
                <Text className='cartridge-alias'>{item.alias || item.sector}</Text>
              </View>

              {/* 底部藏品签：系列标签 + 在岗状态（具体数字收进巡视抽屉） */}
              <View className='cartridge-foot'>
                <Text className='cartridge-series'>{item.sector}</Text>
                <View className='cartridge-status'>
                  <View
                    className={`cartridge-status-dot ${item.shares > 0 ? 'is-live' : 'is-empty'}`}
                  />
                  <Text className='cartridge-status-text'>
                    {item.shares > 0 ? '开工中' : '已占孔'}
                  </Text>
                </View>
              </View>
            </View>
          );
        })}

        {/* 末尾添加卡槽：20/20 全满且无空仓时自动隐藏；奇数个占同行右侧空位，偶数个新起一行 */}
        {showAddSlot && (
          <View
            className={`cartridge-add ${list.length % 2 === 0 ? 'is-full-row' : ''}`}
            onClick={() => openSheet('__company_catalog__')}
          >
            <Text className='cartridge-add-plus'>+</Text>
            <Text className='cartridge-add-label'>
              {isAtHardCap && retiredCount > 0 ? '买回空仓' : '添加公司'}
            </Text>
            <Text className='cartridge-add-sub'>
              {isAtHardCap && retiredCount > 0
                ? `余 ${retiredCount} 空仓 · 免新孔`
                : `余 ${remainingPunches} 孔`}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};
