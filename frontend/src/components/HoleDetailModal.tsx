import React, { useEffect, useState } from 'react';
import { View, Text, Slider } from '@tarojs/components';
import { COMPANIES } from '@/domain/catalog';
import { computeCompanyWithShares } from '@/domain/calculator';
import { formatUndoCompact, getUndoRemainingMs } from '@/domain/punchCard';
import { useGroupStore } from '@/store/GroupContext';
import { ToyFigure } from './ToyFigure';

export const HoleDetailModal: React.FC = () => {
  const {
    selectedHoleIdx,
    punchHistory,
    holdings,
    punchBusy,
    punchError,
    selectHole,
    stepShares,
    previewShares,
    setShares,
    requestRemoveCompany,
    removeCompany,
  } = useGroupStore();

  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const rec = selectedHoleIdx !== null ? punchHistory[selectedHoleIdx] || null : null;
  const undoMs = rec ? getUndoRemainingMs(rec, nowMs) : 0;
  const inGrace = undoMs > 0;

  useEffect(() => {
    if (selectedHoleIdx === null) return;
    setNowMs(Date.now());
    const timer = setInterval(() => setNowMs(Date.now()), 250);
    return () => clearInterval(timer);
  }, [selectedHoleIdx]);

  if (!rec) return null;

  const isCatalogCompany = rec.companyId in COMPANIES;
  const computed =
    rec.active && isCatalogCompany
      ? computeCompanyWithShares(rec.companyId, holdings[rec.companyId] || 0)
      : null;

  const maxSlider = computed
    ? Math.max(
        (computed.defaultShares || computed.demoAddShares || computed.stepShares * 5) * 3,
        computed.shares + computed.stepShares * 5
      )
    : 1000;

  return (
    <View
      className='punch-modal-backdrop'
      onClick={(e) => {
        if (e.target === e.currentTarget && !punchBusy) selectHole(null);
      }}
    >
      <View className='punch-dialog-card hole-detail-modal'>
        <View className='punch-dialog-head'>
          <View>
            <View className='hole-detail-kicker-row'>
              <Text className='punch-detail-hole-tag'>
                #{String(rec.holeIndex).padStart(2, '0')}
              </Text>
              {!rec.active && (
                <Text className='punch-status-pill retired'>已移出</Text>
              )}
            </View>
            <View className='punch-dialog-title'>{rec.name}</View>
          </View>
          <View className='sheet-close-btn' onClick={() => selectHole(null)}>
            ✕
          </View>
        </View>

        {isCatalogCompany && (
          <View className={`hole-detail-hero ${!rec.active ? 'retired' : ''}`}>
            <View className='hole-detail-toy'>
              <ToyFigure id={rec.companyId} showFx={rec.active} />
            </View>
            <View className='hole-detail-meta-col'>
              <View className='hole-detail-alias'>{rec.code}</View>
              <View className='hole-detail-sub'>{rec.date} 落孔</View>
              {!rec.active && rec.removedAt && (
                <View className='hole-detail-removed-date'>
                  {rec.removedAt.slice(0, 10)} 移出
                </View>
              )}
            </View>
          </View>
        )}

        {rec.buyReason && (
          <View className='time-capsule-note'>
            <View className='time-capsule-quote'>「{rec.buyReason}」</View>
          </View>
        )}

        {rec.active && computed && (
          <View className='hole-shares-card'>
            <View className='hole-shares-head'>
              <View className='hole-shares-label-row'>
                <Text className='hole-shares-title'>持股数</Text>
                <Text className='hole-shares-free-tag'>不耗孔</Text>
              </View>
              <View className='catalog-stepper'>
                <View
                  className='catalog-step-btn'
                  onClick={() => stepShares(computed.id, -1)}
                >
                  −
                </View>
                <Text className='catalog-step-val'>
                  {computed.shares.toLocaleString()}
                </Text>
                <View
                  className='catalog-step-btn'
                  onClick={() => stepShares(computed.id, 1)}
                >
                  ＋
                </View>
              </View>
            </View>
            <Slider
              className='taro-share-slider'
              min={computed.stepShares}
              max={maxSlider}
              step={computed.stepShares}
              value={computed.shares}
              activeColor='#1B4B84'
              backgroundColor='#E5E5EA'
              blockSize={20}
              onChanging={(e) => previewShares(computed.id, Number(e.detail.value))}
              onChange={(e) => void setShares(computed.id, Number(e.detail.value))}
            />
          </View>
        )}

        {punchError && (
          <View className='punch-error-banner'>{punchError.message}</View>
        )}

        {rec.active && (
          <View className='punch-dialog-actions'>
            {inGrace ? (
              <View
                className={`punch-btn-undo ${punchBusy ? 'disabled' : ''}`}
                onClick={() => {
                  if (!punchBusy) void removeCompany(rec.companyId, { undo: true });
                }}
              >
                {punchBusy ? '撤销中…' : `撤销 (${formatUndoCompact(undoMs)})`}
              </View>
            ) : (
              <View
                className='punch-btn-danger'
                onClick={() => requestRemoveCompany(rec.companyId)}
              >
                移出
              </View>
            )}
          </View>
        )}
      </View>
    </View>
  );
};
