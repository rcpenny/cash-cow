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
    awayMap,
    unreadPostcardsCount,
    pokeToy,
    recallToyWithPostcard,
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
    const trip = awayMap[item.id];
    if (trip) {
      return (
        <View
          key={item.id}
          className='shelf-spot away-spot'
          onClick={() => {
            recallToyWithPostcard(item.id);
            openSheet('__postcard_mailbox__');
          }}
        >
          <View className='away-sticky-note'>
            <View className='away-note-pin' />
            <Text className='away-note-kicker'>🧳 出差打工中</Text>
            <Text className='away-note-text'>{trip.note}</Text>
            <Text className='away-note-cta'>迎它带明信片回家 ›</Text>
          </View>
        </View>
      );
    }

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
      <View className='cabinet-top-bar'>
        <Text className='cabinet-plate'>
          {`PUNCH CARD · ${punchHistory.length}/${totalPunchCapacity} 孔 · 余 ${remainingPunches}`}
        </Text>
        <View
          className={`cabinet-mailbox-btn ${unreadPostcardsCount > 0 ? 'has-unread' : ''}`}
          onClick={() => openSheet('__postcard_mailbox__')}
        >
          <Text>📮 信箱</Text>
          {unreadPostcardsCount > 0 && (
            <Text className='mailbox-badge'>{unreadPostcardsCount}</Text>
          )}
        </View>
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
