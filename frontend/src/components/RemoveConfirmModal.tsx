import React, { useEffect, useState } from 'react';
import { View, Text } from '@tarojs/components';
import { COMPANIES } from '@/domain/catalog';
import {
  formatUndoCompact,
  getActivePunchRecord,
  getUndoRemainingMs,
} from '@/domain/punchCard';
import { useGroupStore } from '@/store/GroupContext';

export const RemoveConfirmModal: React.FC = () => {
  const {
    pendingRemoveId,
    punchHistory,
    punchBusy,
    punchError,
    cancelRemoveCompany,
    removeCompany,
  } = useGroupStore();

  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (!pendingRemoveId) return;
    setNowMs(Date.now());
    const timer = setInterval(() => setNowMs(Date.now()), 250);
    return () => clearInterval(timer);
  }, [pendingRemoveId]);

  if (!pendingRemoveId) return null;

  const company = COMPANIES[pendingRemoveId];
  const record = getActivePunchRecord(punchHistory, pendingRemoveId);
  const buyReason = (record?.buyReason || '').trim();
  const undoMs = getUndoRemainingMs(record, nowMs);
  const canUndo = undoMs > 0;

  return (
    <View
      className='punch-modal-backdrop'
      onClick={(e) => {
        if (e.target === e.currentTarget && !punchBusy) {
          cancelRemoveCompany();
        }
      }}
    >
      <View className='punch-dialog-card'>
        <View className='punch-dialog-head'>
          <View className='punch-dialog-title'>移出 {company.name}？</View>
          <View className='sheet-close-btn' onClick={cancelRemoveCompany}>
            ✕
          </View>
        </View>

        {buyReason && (
          <View className='time-capsule-note'>
            <View className='time-capsule-quote'>「{buyReason}」</View>
          </View>
        )}

        <View className={canUndo ? 'undo-grace-callout' : 'remove-warning-box'}>
          {canUndo
            ? '10 秒内撤回将返还此孔。'
            : '移出后孔位不返还，将留「已移出」印记。'}
        </View>

        {punchError && (
          <View className='punch-error-banner'>{punchError.message}</View>
        )}

        <View className='punch-dialog-actions'>
          <View className='punch-btn-keep' onClick={cancelRemoveCompany}>
            再拿一拿
          </View>
          {canUndo ? (
            <View
              className={`punch-btn-undo ${punchBusy ? 'disabled' : ''}`}
              onClick={() => {
                if (!punchBusy) void removeCompany(pendingRemoveId, { undo: true });
              }}
            >
              {punchBusy ? '撤销中…' : `撤销 (${formatUndoCompact(undoMs)})`}
            </View>
          ) : (
            <View
              className={`punch-btn-danger ${punchBusy ? 'disabled' : ''}`}
              onClick={() => {
                if (!punchBusy) void removeCompany(pendingRemoveId, { undo: false });
              }}
            >
              {punchBusy ? '移出中…' : '确认移出'}
            </View>
          )}
        </View>
      </View>
    </View>
  );
};
