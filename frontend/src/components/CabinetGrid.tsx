import React, { useRef, useState } from 'react';
import { View, Text } from '@tarojs/components';
import { MAX_ACTIVE_SLOTS, useGroupStore } from '@/store/GroupContext';
import { triggerHaptic } from '@/platform/haptic';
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
  const touchStateRef = useRef<{
    timer: ReturnType<typeof setTimeout> | null;
    dragging: boolean;
    fromId: CompanyId | null;
    targetId: CompanyId | null;
    startX: number;
    startY: number;
    ghost: HTMLDivElement | null;
  }>({
    timer: null,
    dragging: false,
    fromId: null,
    targetId: null,
    startX: 0,
    startY: 0,
    ghost: null,
  });

  const cleanupTouchDrag = () => {
    const ts = touchStateRef.current;
    if (ts.timer) {
      clearTimeout(ts.timer);
      ts.timer = null;
    }
    if (ts.ghost) {
      ts.ghost.remove();
      ts.ghost = null;
    }
    ts.dragging = false;
    ts.fromId = null;
    ts.targetId = null;
    setDraggedId(null);
    setDragOverId(null);
  };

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
        data-cubby-id={item.id}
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
        onTouchStart={(e: any) => {
          const touches = e?.touches;
          if (!touches || touches.length !== 1) return;
          const t = touches[0];
          const ts = touchStateRef.current;
          ts.startX = t.clientX;
          ts.startY = t.clientY;
          ts.fromId = item.id;
          const spotEl = e.currentTarget as HTMLElement | null;
          ts.timer = setTimeout(() => {
            ts.dragging = true;
            setDraggedId(item.id);
            triggerHaptic('medium');
            if (typeof document !== 'undefined' && spotEl) {
              const img = spotEl.querySelector('img, svg');
              const ghost = document.createElement('div');
              ghost.className = 'touch-drag-ghost';
              if (img) {
                const clone = img.cloneNode(true) as HTMLElement;
                clone.style.width = '76px';
                clone.style.height = '76px';
                clone.style.objectFit = 'contain';
                ghost.appendChild(clone);
              }
              ghost.style.left = `${t.clientX}px`;
              ghost.style.top = `${t.clientY}px`;
              document.body.appendChild(ghost);
              ts.ghost = ghost;
            }
          }, 220);
        }}
        onTouchMove={(e: any) => {
          const touches = e?.touches;
          if (!touches || touches.length !== 1) return;
          const t = touches[0];
          const ts = touchStateRef.current;
          if (!ts.dragging) {
            if (Math.hypot(t.clientX - ts.startX, t.clientY - ts.startY) > 8 && ts.timer) {
              clearTimeout(ts.timer);
              ts.timer = null;
            }
            return;
          }
          e.preventDefault?.();
          if (ts.ghost) {
            ts.ghost.style.left = `${t.clientX}px`;
            ts.ghost.style.top = `${t.clientY}px`;
          }
          if (typeof document !== 'undefined') {
            const under = document
              .elementFromPoint(t.clientX, t.clientY)
              ?.closest('.shelf-spot[data-cubby-id]') as HTMLElement | null;
            const targetId = (under?.dataset?.cubbyId || null) as CompanyId | null;
            if (targetId && targetId !== item.id) {
              ts.targetId = targetId;
              setDragOverId(targetId);
            } else {
              ts.targetId = null;
              setDragOverId(null);
            }
          }
        }}
        onTouchEnd={() => {
          const ts = touchStateRef.current;
          if (ts.dragging) {
            const fromId = ts.fromId;
            const toId = ts.targetId;
            cleanupTouchDrag();
            justDraggedUntilRef.current = Date.now() + 300;
            if (fromId && toId && fromId !== toId) {
              reorderCompanies(fromId, toId);
            }
          } else {
            cleanupTouchDrag();
          }
        }}
        onTouchCancel={cleanupTouchDrag}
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
      <View className='gallery-stage'>
        {tiers.map(([a, b], idx) => (
          <View className='gallery-tier' key={`${a.id}-${idx}`}>
            <View className='gallery-row'>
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
            <View className='gallery-ledge'>
              <View className='gallery-ledge-top' />
              <View className='gallery-ledge-edge' />
            </View>
            <View className='gallery-labels'>
              <View className='gallery-label-btn' onClick={() => openSheet(a.id)}>
                <Text className='gallery-code'>{a.code}</Text>
                <Text className='gallery-name'>{a.name}</Text>
              </View>
              {b ? (
                <View className='gallery-label-btn' onClick={() => openSheet(b.id)}>
                  <Text className='gallery-code'>{b.code}</Text>
                  <Text className='gallery-name'>{b.name}</Text>
                </View>
              ) : (
                <View
                  className='gallery-label-btn'
                  onClick={() => openSheet('__company_catalog__')}
                >
                  <Text className='gallery-code is-muted'>＋ 新增藏品</Text>
                </View>
              )}
            </View>
          </View>
        ))}

        {/* 底部空位展台 */}
        <View className='gallery-tier'>
          <View className='gallery-row'>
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
          <View className='gallery-ledge'>
            <View className='gallery-ledge-top' />
            <View className='gallery-ledge-edge' />
          </View>
          <View className='gallery-labels'>
            <View
              className='gallery-label-btn'
              onClick={() => openSheet('__company_catalog__')}
            >
              <Text className='gallery-code is-muted'>可打孔</Text>
            </View>
            <View
              className='gallery-label-btn'
              onClick={() => (canAddMore ? openSheet('__company_catalog__') : setActiveTab('hq'))}
            >
              <Text className='gallery-code is-muted'>{canAddMore ? '可打孔' : '待解锁'}</Text>
            </View>
          </View>
        </View>
      </View>

      <View className='map-caption'>拖动公仔排序 · 轻戳听它汇报 · 点代码巡视</View>
    </View>
  );
};
