import React, { useMemo, useState } from 'react';
import { View, Text, Input } from '@tarojs/components';
import { ALL_CATALOG_IDS, COMPANIES } from '@/domain/catalog';
import { computeCompanyWithShares, fmtExact } from '@/domain/calculator';
import type { CompanyId } from '@/domain/types';
import { MIN_PUNCH_SHARES, useGroupStore } from '@/store/GroupContext';
import { PuncherIcon } from './PuncherIcon';
import { ToyFigure } from './ToyFigure';

export const OnboardingModal: React.FC = () => {
  const {
    showOnboarding,
    punchBusy,
    addCompany,
    resetDemoData,
    dismissOnboarding,
  } = useGroupStore();

  const [selectedId, setSelectedId] = useState<CompanyId>('moutai');
  const [sharesMap, setSharesMap] = useState<Partial<Record<CompanyId, number>>>({});
  const [reason, setReason] = useState<string>('');
  const [punchingAnim, setPunchingAnim] = useState(false);

  const selectedCompany = COMPANIES[selectedId];
  const currentShares =
    sharesMap[selectedId] ??
    selectedCompany.defaultShares ??
    selectedCompany.demoAddShares ??
    selectedCompany.stepShares;

  const preview = useMemo(
    () => computeCompanyWithShares(selectedId, currentShares),
    [selectedId, currentShares]
  );

  if (!showOnboarding) return null;

  const stepCurrentShares = (delta: number) => {
    const minShares = Math.max(MIN_PUNCH_SHARES, selectedCompany.stepShares);
    const next = Math.max(minShares, currentShares + delta * selectedCompany.stepShares);
    setSharesMap((prev) => ({ ...prev, [selectedId]: next }));
  };

  const handlePunchFirstHole = async () => {
    if (punchBusy || punchingAnim) return;
    setPunchingAnim(true);
    setTimeout(async () => {
      await addCompany(selectedId, {
        shares: currentShares,
        reason: reason.trim(),
      });
      setPunchingAnim(false);
    }, 340);
  };

  return (
    <View className='onboarding-backdrop'>
      <View className='onboarding-card'>
        <View className='onboarding-top-row'>
          <View className='onboarding-brand-chip'>
            <PuncherIcon size={28} active={punchingAnim} />
            <Text className='onboarding-serial'>NO. 0001 · 20-SLOT PUNCH CARD</Text>
          </View>
          <View className='onboarding-skip-btn' onClick={dismissOnboarding}>
            稍后再打
          </View>
        </View>

        <View className='onboarding-quote-box'>
          <View className='onboarding-quote-mark'>“</View>
          <View className='onboarding-quote-text'>
            如果一生只有 20 次投资机会，你会在第 1 个孔写下哪家公司？
          </View>
          <View className='onboarding-quote-sub'>
            免费赠送前 4 个卡槽 · 加仓与分红复投永不耗孔 · 打孔后 10 分钟内支持手滑撤销
          </View>
        </View>

        {/* 20 孔打孔卡缩略预览：第 01 孔高亮脉动 */}
        <View className='onboarding-mini-grid'>
          {Array.from({ length: 20 }).map((_, idx) => {
            const isFirst = idx === 0;
            const isFree = idx < 4;
            return (
              <View
                key={idx}
                className={`onboarding-mini-hole ${
                  isFirst
                    ? punchingAnim
                      ? 'punched-now'
                      : 'target-first'
                    : isFree
                    ? 'free-slot'
                    : 'locked-slot'
                }`}
              >
                <Text>{String(idx + 1).padStart(2, '0')}</Text>
              </View>
            );
          })}
        </View>

        {/* 选择第 1 家公司 */}
        <View className='onboarding-section-label'>
          <Text>① 挑选你的第 1 家现金牛公司</Text>
          <Text className='onboarding-section-sub'>严选 8 家</Text>
        </View>
        <View className='onboarding-company-grid'>
          {ALL_CATALOG_IDS.map((id) => {
            const c = COMPANIES[id];
            const active = selectedId === id;
            return (
              <View
                key={id}
                className={`onboarding-company-chip ${active ? 'active' : ''}`}
                onClick={() => setSelectedId(id)}
              >
                <View className='onboarding-chip-toy'>
                  <ToyFigure id={id} showFx={false} />
                </View>
                <Text className='onboarding-chip-name'>{c.name}</Text>
                <Text className='onboarding-chip-code'>{c.code}</Text>
              </View>
            );
          })}
        </View>

        {/* 持股数与即时穿透预览 */}
        <View className='onboarding-shares-box'>
          <View className='onboarding-shares-head'>
            <View>
              <Text className='onboarding-shares-title'>② 持有 {selectedCompany.name}</Text>
              <View className='onboarding-shares-preview'>
                年落袋 <Text className='bold-navy'>{fmtExact(preview.dividend)}</Text> · 约{' '}
                {Math.round(preview.physicalVal).toLocaleString()} {selectedCompany.physical.shortUnit}
              </View>
            </View>
            <View className='catalog-stepper'>
              <View className='catalog-step-btn' onClick={() => stepCurrentShares(-1)}>
                −
              </View>
              <Text className='catalog-step-val'>{currentShares.toLocaleString()}</Text>
              <View className='catalog-step-btn' onClick={() => stepCurrentShares(1)}>
                ＋
              </View>
            </View>
          </View>

          <View className='onboarding-capsule-wrap'>
            <Text className='onboarding-capsule-label'>③ 买入理由时间胶囊（选填）</Text>
            <Input
              className='onboarding-capsule-input'
              placeholder='写给未来的自己：为什么看好这门好生意？'
              value={reason}
              onInput={(e) => setReason(e.detail.value)}
            />
          </View>
        </View>

        <View
          className={`hq-cta-btn onboarding-punch-btn ${punchBusy ? 'disabled' : ''}`}
          onClick={handlePunchFirstHole}
        >
          {punchingAnim
            ? '咔哒！正在落印第 01 孔...'
            : `🔘 咔哒 · 打下第 01 孔并拆盲盒（${selectedCompany.name}）`}
        </View>

        <View className='onboarding-foot-link' onClick={resetDemoData}>
          想直接逛逛？一键恢复 4 家示范公司
        </View>
      </View>
    </View>
  );
};
