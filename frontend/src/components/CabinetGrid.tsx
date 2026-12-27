import React, { useRef, useState } from 'react';
import { View, Text } from '@tarojs/components';
import { fmtCompact } from '@/domain/calculator';
import { MAX_ACTIVE_SLOTS, useGroupStore } from '@/store/GroupContext';
import { triggerHaptic } from '@/platform/haptic';
import type { CompanyId, ComputedCompany } from '@/domain/types';
import {
  PixelCowIcon,
  resolvePixelCowSector,
  SECTOR_LED_COLOR,
} from './PixelCowIcon';

function formatMiniUnit(c: ComputedCompany): string {
  const val = Math.round(c.physicalVal);
  if (c.physical.type === 'bank') {
    return `¥${val.toLocaleString()}万贷`;
  }
  if (val >= 10000) {
    return `${(val / 10000).toFixed(1)}万${c.physical.shortUnit}`;
  }
  return `${val.toLocaleString()} ${c.physical.shortUnit}`;
}

export const CabinetGrid: React.FC = () => {
  const {
    list,
    punchHistory,
    totalPunchCapacity,
    justAddedId,
    remainingPunches,
    openSheet,
    reorderCompanies,
  } = useGroupStore();

  const [draggedId, setDraggedId] = useState<CompanyId | null>(null);
  const [dragOverId, setDragOverId] = useState<CompanyId | null>(null);
  const [reorderMode, setReorderMode] = useState<boolean>(false);
  const [selectedSwapId, setSelectedSwapId] = useState<CompanyId | null>(null);
  const justDraggedUntilRef = useRef(0);

  const isAtHardCap = totalPunchCapacity >= MAX_ACTIVE_SLOTS && remainingPunches === 0;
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
            {isAtHardCap && retiredCount > 0 ? '买回空仓公司' : '打孔收录新公司'}
          </Text>
          <Text className='cartridge-add-sub'>
            {isAtHardCap && retiredCount > 0
              ? `余 ${retiredCount} 个空仓 · 免新孔`
              : remainingPunches > 0
                ? `先打一孔 · 余 ${remainingPunches} 孔`
                : '先去上方扩容孔位'}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View className='cartridge-bay'>
      {reorderMode && (
        <View className='cartridge-reorder-bar'>
          <Text className='cartridge-reorder-tip'>
            {selectedSwapId ? '再点另一枚卡匣完成交换' : '点选两枚卡匣交换顺序'}
          </Text>
          <View
            className='crt-cmd-btn is-primary'
            onClick={() => {
              setReorderMode(false);
              setSelectedSwapId(null);
            }}
          >
            <Text>完成</Text>
          </View>
        </View>
      )}

      <View className='cartridge-grid'>
        {list.map((item, idx) => {
          const isNew = justAddedId === item.id;
          const isDragging = draggedId === item.id;
          const isDragOver = dragOverId === item.id && draggedId !== item.id;
          const isSwapSelected = reorderMode && selectedSwapId === item.id;
          const sectorKey = resolvePixelCowSector(item.sector, item.physical.type);
          const ledColor = SECTOR_LED_COLOR[sectorKey];
          const slotNum = String(idx + 1).padStart(2, '0');

          return (
            <View
              key={item.id}
              data-cubby-id={item.id}
              className={`cartridge ${isNew ? 'just-added' : ''} ${
                isDragging ? 'dragging' : ''
              } ${isDragOver ? 'drag-over' : ''} ${isSwapSelected ? 'is-swap-selected' : ''}`}
              // @ts-ignore H5 drag & drop support
              draggable={!reorderMode}
              onLongPress={() => {
                if (list.length < 2) return;
                triggerHaptic('medium');
                setReorderMode(true);
                setSelectedSwapId(item.id);
              }}
              onDragStart={(e: any) => {
                setDraggedId(item.id);
                if (e?.dataTransfer) {
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', item.id);
                }
              }}
              onDragEnd={() => {
                setDraggedId(null);
                setDragOverId(null);
              }}
              onDragOver={(e: any) => {
                e?.preventDefault?.();
                if (draggedId && draggedId !== item.id) {
                  setDragOverId(item.id);
                }
              }}
              onDragLeave={() => {
                setDragOverId((curr) => (curr === item.id ? null : curr));
              }}
              onDrop={(e: any) => {
                e?.preventDefault?.();
                const fromId = (draggedId || e?.dataTransfer?.getData?.('text/plain')) as CompanyId;
                setDraggedId(null);
                setDragOverId(null);
                if (fromId && fromId !== item.id) {
                  justDraggedUntilRef.current = Date.now() + 260;
                  reorderCompanies(fromId, item.id);
                }
              }}
              onClick={() => {
                if (Date.now() < justDraggedUntilRef.current) return;
                if (reorderMode) {
                  if (!selectedSwapId) {
                    setSelectedSwapId(item.id);
                    triggerHaptic('light');
                  } else if (selectedSwapId === item.id) {
                    setSelectedSwapId(null);
                  } else {
                    reorderCompanies(selectedSwapId, item.id);
                    setSelectedSwapId(null);
                  }
                  return;
                }
                openSheet(item.id);
              }}
            >
              {/* 卡匣顶部：槽号 + 防滑纹 + 状态 LED */}
              <View className='cartridge-top'>
                <Text className='cartridge-no'>NO.{slotNum}</Text>
                <View className='cartridge-grip' />
                <View className='cartridge-led' style={{ backgroundColor: ledColor }} />
              </View>

              {/* 卡匣主体：1-bit 像素小奶牛公仔 + 公司名与代码 */}
              <View className='cartridge-mid'>
                <View className='cartridge-icon-well'>
                  <PixelCowIcon companyId={item.id} sector={sectorKey} size={32} />
                </View>
                <View className='cartridge-title-col'>
                  <Text className='cartridge-name'>{item.name}</Text>
                  <Text className='cartridge-code'>{item.code}</Text>
                </View>
              </View>

              {/* 卡匣底部：迷你内凹 LCD 读数条 */}
              <View className='cartridge-lcd'>
                <Text className='cartridge-lcd-div'>{fmtCompact(item.dividend)}</Text>
                <Text className='cartridge-lcd-unit'>{formatMiniUnit(item)}</Text>
              </View>
            </View>
          );
        })}

        {/* 末尾打孔卡槽：20/20 全满且无空仓时自动隐藏；奇数个占同行右侧空位，偶数个新起一行 */}
        {showAddSlot && (
          <View
            className={`cartridge-add ${list.length % 2 === 0 ? 'is-full-row' : ''}`}
            onClick={() => openSheet('__company_catalog__')}
          >
            <Text className='cartridge-add-plus'>+</Text>
            <Text className='cartridge-add-label'>
              {isAtHardCap && retiredCount > 0 ? '买回空仓' : '打孔收录'}
            </Text>
            <Text className='cartridge-add-sub'>
              {isAtHardCap && retiredCount > 0
                ? `余 ${retiredCount} 空仓 · 免新孔`
                : remainingPunches > 0
                  ? `先打一孔 · 余 ${remainingPunches} 孔`
                  : '孔位已满 · 去扩容'}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};
