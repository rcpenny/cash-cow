import React, { useRef, useState } from 'react';
import { View, Text } from '@tarojs/components';
import { MAX_ACTIVE_SLOTS, useGroupStore } from '@/store/GroupContext';
import type { CompanyId, ComputedCompany } from '@/domain/types';
import { ToyFigure } from './ToyFigure';

export const CabinetGrid: React.FC = () => {
  const {
    list,
    remainingPunches,
    punchHistory,
    totalPunchCapacity,
    pokedId,
    pokeText,
    justAddedId,
    pokeToy,
    openSheet,
    setActiveTab,
    reorderCompanies,
  } = useGroupStore();

  const [draggedId, setDraggedId] = useState<CompanyId | null>(null);
  const [dragOverId, setDragOverId] = useState<CompanyId | null>(null);
  const justDraggedUntilRef = useRef(0);

  const canAddMore = remainingPunches > 0 && list.length < MAX_ACTIVE_SLOTS;
  const tiers: Array<[ComputedCompany, ComputedCompany | undefined]> = [];
  for (let i = 0; i < list.length; i += 2) {
    tiers.push([list[i], list[i + 1]]);
  }

  const handleSpotClick = (id: CompanyId) => {
    if (Date.now() < justDraggedUntilRef.current) return;
    pokeToy(id);
  };

  const renderSpot = (item: ComputedCompany) => {
    const isPoked = pokedId === item.id;
    const isNew = justAddedId === item.id;
    const isDragging = draggedId === item.id;
    const isDragOver = dragOverId === item.id && draggedId !== item.id;

    return (
      <View
        key={item.id}
        className={`shelf-spot ${isPoked ? 'is-poked' : ''} ${isNew ? 'just-added' : ''} ${
          isDragging ? 'dragging' : ''
        } ${isDragOver ? 'drag-over' : ''}`}
        // @ts-ignore H5 drag & drop support
        draggable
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
        onClick={() => handleSpotClick(item.id)}
      >
        {isPoked && (
          <View
            className='poke-bubble'
            onClick={(e) => {
              e.stopPropagation();
              openSheet(item.id);
            }}
          >
            <Text>{pokeText}</Text>
            <Text className='poke-inspect-link'>巡视 ›</Text>
          </View>
        )}
        <ToyFigure id={item.id} />
      </View>
    );
  };

  return (
    <View className='cabinet-card'>
      <View className='cabinet-top-bar'>
        <Text className='cabinet-plate'>
          {`PUNCH CARD · 已打 ${punchHistory.length}/${totalPunchCapacity} 孔 · 余 ${remainingPunches}`}
        </Text>
        <Text className='cabinet-drag-hint'>可拖动排序</Text>
      </View>

      <View className='shelf-cabinet'>
        {tiers.map(([a, b], idx) => (
          <View className='shelf-tier' key={`${a.id}-${idx}`}>
            <View className='shelf-row'>
              {renderSpot(a)}
              {b ? (
                renderSpot(b)
              ) : (
                <View
                  className='shelf-empty-prop'
                  style={{ cursor: 'pointer' }}
                  onClick={() => openSheet('__company_catalog__')}
                >
                  <View className='mystery-box'>＋</View>
                  <View className='stand-ring' />
                </View>
              )}
            </View>
            <View className='shelf-plank'>
              <View className='shelf-plank-top' />
              <View className='shelf-plank-front'>
                <View className='shelf-plaque' onClick={() => openSheet(a.id)}>
                  <Text className='plaque-code'>{a.code}</Text>
                </View>
                {b ? (
                  <View className='shelf-plaque' onClick={() => openSheet(b.id)}>
                    <Text className='plaque-code'>{b.code}</Text>
                  </View>
                ) : (
                  <View
                    className='shelf-plaque dashed'
                    style={{ cursor: 'pointer' }}
                    onClick={() => openSheet('__company_catalog__')}
                  >
                    <Text className='plaque-code muted'>EMPTY</Text>
                  </View>
                )}
              </View>
            </View>
          </View>
        ))}

        {/* 底部空置 & 待扩容展格 */}
        <View className='shelf-tier'>
          <View className='shelf-row'>
            <View
              className='shelf-empty-prop'
              style={{ cursor: 'pointer' }}
              onClick={() => openSheet('__company_catalog__')}
            >
              <View className='mystery-box'>＋</View>
              <View className='stand-ring' />
            </View>
            {canAddMore ? (
              <View
                className='shelf-empty-prop'
                style={{ cursor: 'pointer' }}
                onClick={() => openSheet('__company_catalog__')}
              >
                <View className='mystery-box'>＋</View>
                <View className='stand-ring' />
              </View>
            ) : (
              <View
                className='shelf-empty-prop'
                style={{ cursor: 'pointer' }}
                onClick={() => setActiveTab('hq')}
              >
                <View className='mystery-box locked'>🔒</View>
                <View className='stand-ring' />
              </View>
            )}
          </View>
          <View className='shelf-plank'>
            <View className='shelf-plank-top' />
            <View className='shelf-plank-front'>
              <View
                className='shelf-plaque dashed'
                style={{ cursor: 'pointer' }}
                onClick={() => openSheet('__company_catalog__')}
              >
                <Text className='plaque-code muted'>EMPTY</Text>
              </View>
              {canAddMore ? (
                <View
                  className='shelf-plaque dashed'
                  style={{ cursor: 'pointer' }}
                  onClick={() => openSheet('__company_catalog__')}
                >
                  <Text className='plaque-code muted'>EMPTY</Text>
                </View>
              ) : (
                <View
                  className='shelf-plaque dashed'
                  style={{ cursor: 'pointer' }}
                  onClick={() => setActiveTab('hq')}
                >
                  <Text className='plaque-code muted'>LOCKED</Text>
                </View>
              )}
            </View>
          </View>
        </View>
      </View>

      <View className='map-caption'>拖动展格排序 · 轻戳公仔听它汇报 · 再点或点铭牌巡视</View>
    </View>
  );
};
