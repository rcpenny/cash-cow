import React, { useEffect, useState } from 'react';
import { View, Text } from '@tarojs/components';
import {
  MAX_ACTIVE_SLOTS,
  PACK_PRICE_CNY,
  PACK_PUNCH_SIZE,
  UNDO_WINDOW_SECONDS,
  formatUndoCompact,
  getUndoRemainingMs,
} from '@/domain/punchCard';
import { useGroupStore } from '@/store/GroupContext';
import { PunchMachineLogo } from '@/components/PunchMachineLogo';
import { ToyFigure } from '@/components/ToyFigure';

const RING_RADIUS = 25;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const PrecisionLockIcon: React.FC = () => (
  <svg
    className='hole-svg-lock'
    viewBox='0 0 24 24'
    fill='none'
    aria-hidden='true'
  >
    <path
      d='M8.25 10.5V7.75C8.25 5.68 9.93 4 12 4C14.07 4 15.75 5.68 15.75 7.75V10.5'
      stroke='currentColor'
      strokeWidth='1.55'
      strokeLinecap='round'
    />
    <rect
      x='5.75'
      y='10.5'
      width='12.5'
      height='9.5'
      rx='2.8'
      stroke='currentColor'
      strokeWidth='1.55'
    />
    <circle cx='12' cy='14.8' r='1.15' fill='currentColor' />
    <path
      d='M12 15.8V17.4'
      stroke='currentColor'
      strokeWidth='1.4'
      strokeLinecap='round'
    />
  </svg>
);

const TargetCrosshairIcon: React.FC = () => (
  <svg
    className='hole-svg-plus'
    viewBox='0 0 24 24'
    fill='none'
    aria-hidden='true'
  >
    <path
      d='M12 6.5V17.5M6.5 12H17.5'
      stroke='currentColor'
      strokeWidth='1.65'
      strokeLinecap='round'
    />
  </svg>
);

const RetiredSlashIcon: React.FC = () => (
  <svg
    className='hole-svg-retired'
    viewBox='0 0 36 36'
    fill='none'
    aria-hidden='true'
  >
    <path
      d='M11.5 24.5L24.5 11.5'
      stroke='currentColor'
      strokeWidth='1.5'
      strokeLinecap='round'
    />
  </svg>
);

export const HomeView: React.FC = () => {
  const {
    list,
    punchHistory,
    totalPunchCapacity,
    remainingPunches,
    unboxId,
    justAddedId,
    punchBusy,
    punchError,
    openComposer,
    selectHole,
    openPackModal,
    removeCompany,
  } = useGroupStore();

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const activeGraceRecords = punchHistory.filter(
    (rec) => getUndoRemainingMs(rec, nowMs) > 0
  );
  const showFloatingUndo = !unboxId && activeGraceRecords.length > 0;

  useEffect(() => {
    if (activeGraceRecords.length === 0) return;
    const timer = setInterval(() => setNowMs(Date.now()), 100);
    return () => clearInterval(timer);
  }, [activeGraceRecords.length]);

  const punchSlotsToShow = Math.max(
    MAX_ACTIVE_SLOTS,
    totalPunchCapacity,
    punchHistory.length
  );
  const totalGraceMs = UNDO_WINDOW_SECONDS * 1000;

  return (
    <View className='view active punch-home-view'>
      {/* 提前关闭开箱弹窗且仍在 10 秒反悔期时的悬浮撤回条 */}
      {showFloatingUndo && (
        <View className='home-undo-float-stack'>
          {activeGraceRecords.map((rec) => {
            const remainMs = getUndoRemainingMs(rec, nowMs);
            return (
              <View
                className='home-undo-float-pill'
                key={`${rec.holeIndex}-${rec.companyId}`}
              >
                <Text className='home-undo-float-title'>
                  #{String(rec.holeIndex).padStart(2, '0')} · {rec.name}
                </Text>
                <View
                  className={`home-undo-float-btn ${punchBusy ? 'disabled' : ''}`}
                  onClick={() => {
                    if (!punchBusy) void removeCompany(rec.companyId, { undo: true });
                  }}
                >
                  撤回 ({formatUndoCompact(remainMs)})
                </View>
              </View>
            );
          })}
        </View>
      )}

      {/* 实体档案打孔纸（Physical Archival Punch Ticket） */}
      <View className='ticket-sheet'>
        {/* 顶部票根区 */}
        <View className='ticket-stub-top'>
          <View className='ticket-serial-bar'>
            <Text className='ticket-serial-kicker'>OMAHA · LIFETIME TICKET</Text>
            <Text className='ticket-serial-count'>
              {String(punchHistory.length).padStart(2, '0')} / {MAX_ACTIVE_SLOTS}
            </Text>
          </View>

          <View className='punch-header'>
            <View className='punch-header-left'>
              <PunchMachineLogo />
              <View className='punch-header-title'>20 孔打孔卡</View>
            </View>
            <View className={`punch-metric-pill ${remainingPunches > 0 ? 'has-slots' : ''}`}>
              <Text className='punch-metric-rem'>余 {remainingPunches} 孔</Text>
            </View>
          </View>

          <View className='buffett-quote-plaque'>
            <Text className='buffett-quote-glyph'>“</Text>
            <View className='buffett-quote-copy'>
              给你一张只有 20 个孔的卡片，代表你一生能做的全部投资，打满即止。
            </View>
            <View className='buffett-quote-author'>
              <Text className='buffett-quote-dash'>—</Text>
              <Text>沃伦·巴菲特</Text>
            </View>
          </View>
        </View>

        {/* 实体撕票虚线 + 左右半圆缺口 */}
        <View className='ticket-perforation'>
          <View className='ticket-notch ticket-notch-left' />
          <View className='ticket-tear-line' />
          <View className='ticket-notch ticket-notch-right' />
        </View>

        {/* 主打孔区：4×5 实体穿透打孔矩阵 */}
        <View className='ticket-body'>
          <View className='punch-grid'>
            {Array.from({ length: punchSlotsToShow }).map((_, idx) => {
              const rec = punchHistory[idx];
              const numLabel = String(idx + 1).padStart(2, '0');
              const isNextTarget =
                !rec && idx === punchHistory.length && idx < totalPunchCapacity;

              if (rec) {
                const remainMs = getUndoRemainingMs(rec, nowMs);
                const inGrace = remainMs > 0;
                const graceProgress = Math.max(0, Math.min(1, remainMs / totalGraceMs));
                const dashOffset = RING_CIRCUMFERENCE * (1 - graceProgress);
                const isJustAdded = rec.active && justAddedId === rec.companyId;

                return (
                  <View
                    className={`punch-cell ${
                      rec.active ? 'punched' : 'punched-retired'
                    } ${inGrace ? 'in-grace' : ''} ${isJustAdded ? 'punch-just-hit' : ''}`}
                    key={idx}
                    onClick={() => selectHole(idx)}
                  >
                    <View className='punch-socket'>
                      {inGrace && (
                        <svg
                          className='punch-grace-ring'
                          viewBox='0 0 54 54'
                          aria-hidden='true'
                        >
                          <circle
                            className='punch-grace-track'
                            cx='27'
                            cy='27'
                            r={RING_RADIUS}
                            fill='none'
                            strokeWidth='2.2'
                          />
                          <circle
                            className='punch-grace-arc'
                            cx='27'
                            cy='27'
                            r={RING_RADIUS}
                            fill='none'
                            strokeWidth='2.4'
                            strokeDasharray={RING_CIRCUMFERENCE}
                            strokeDashoffset={dashOffset}
                            strokeLinecap='round'
                            transform='rotate(-90 27 27)'
                          />
                        </svg>
                      )}
                      <View className='punch-hole'>
                        {rec.active ? (
                          <Text className='punch-cavity-num'>{numLabel}</Text>
                        ) : (
                          <RetiredSlashIcon />
                        )}
                      </View>
                    </View>
                    <Text className='punch-cell-label'>
                      {rec.active ? rec.name.slice(0, 2) : '已移出'}
                    </Text>
                  </View>
                );
              }

              if (idx < totalPunchCapacity) {
                return (
                  <View
                    className={`punch-cell available ${isNextTarget ? 'hole-next-target' : ''}`}
                    key={idx}
                    onClick={openComposer}
                  >
                    <View className='punch-socket'>
                      <View className='punch-hole'>
                        <TargetCrosshairIcon />
                      </View>
                    </View>
                    <Text className='punch-cell-label'>{numLabel}</Text>
                  </View>
                );
              }

              return (
                <View
                  className='punch-cell locked'
                  key={idx}
                  onClick={openPackModal}
                >
                  <View className='punch-socket'>
                    <View className='punch-hole'>
                      <PrecisionLockIcon />
                    </View>
                  </View>
                  <Text className='punch-cell-label'>{numLabel}</Text>
                </View>
              );
            })}
          </View>

          {punchError && (
            <View className='punch-error-banner'>{punchError.message}</View>
          )}
        </View>

        {/* 底部票尾：余孔为 0 时提供解锁入口，否则展示克制档案注脚 */}
        <View className='ticket-stub-footer'>
          {remainingPunches === 0 && list.length < MAX_ACTIVE_SLOTS ? (
            <View className='ticket-unlock-pill' onClick={openPackModal}>
              解锁下一组 {PACK_PUNCH_SIZE} 孔 · ¥{PACK_PRICE_CNY}
            </View>
          ) : (
            <Text className='ticket-footer-serial'>
              LIFETIME TICKET · 20 SLOTS · 仅作个人持股记录
            </Text>
          )}
        </View>
      </View>

      {/* 已落印在柜公司列表 */}
      {list.length > 0 && (
        <View className='punched-holdings-list'>
          {list.map((c) => {
            const holeIdx = punchHistory.findIndex(
              (r) => r.companyId === c.id && r.active
            );
            const rec = holeIdx >= 0 ? punchHistory[holeIdx] : null;
            return (
              <View
                className='punched-holding-card'
                key={c.id}
                onClick={() => {
                  if (holeIdx >= 0) selectHole(holeIdx);
                }}
              >
                <View className='punched-holding-toy'>
                  <ToyFigure id={c.id} showFx={false} />
                </View>
                <View className='punched-holding-info'>
                  <View className='punched-holding-top'>
                    <View className='punched-holding-name-row'>
                      {rec && (
                        <Text className='punched-holding-hole'>
                          #{String(rec.holeIndex).padStart(2, '0')}
                        </Text>
                      )}
                      <Text className='punched-holding-name'>{c.name}</Text>
                    </View>
                    <Text className='punched-holding-shares'>
                      {c.shares.toLocaleString()} 股 ›
                    </Text>
                  </View>
                  {rec?.buyReason && (
                    <View className='punched-holding-sub'>「{rec.buyReason}」</View>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
};
