import React, { useMemo, useState } from 'react';
import { View, Text, Image } from '@tarojs/components';
import type { CompanyId } from '@/domain/types';
import {
  fmtExact,
  formatOwnerOutputLine,
} from '@/domain/calculator';
import { getCompanyHealthBrief } from '@/domain/catalog';
import { MAX_ACTIVE_SLOTS, useGroupStore } from '@/store/GroupContext';
import { PixelCowIcon, resolvePixelCowSector } from '@/components/PixelCowIcon';
import oaktreeSeedEmblem from '@/assets/oaktree-seed-emblem.png';

const COLD_START_COMPANIES: Array<{ id: CompanyId; label: string }> = [
  { id: 'moutai', label: '贵州茅台' },
  { id: 'cmb', label: '招商银行' },
  { id: 'cypc', label: '长江电力' },
];

const COLD_START_SHARES = [100, 500, 1000] as const;

export const HomeView: React.FC = () => {
  const {
    list,
    punchHistory,
    remainingPunches,
    groupSummary,
    unreadReplyCount,
    justAddedId,
    backendStatus,
    getComputedCompany,
    openSheet,
    openBuybackCatalog,
  } = useGroupStore();

  const [demoId, setDemoId] = useState<CompanyId>('moutai');
  const [demoShares, setDemoShares] = useState<number>(100);

  const companyCount = groupSummary ? groupSummary.companyCount : list.length;

  const sortedList = useMemo(
    () => [...list].sort((a, b) => b.dividend - a.dividend),
    [list]
  );

  const demoCompany = useMemo(
    () => getComputedCompany(demoId, demoShares),
    [getComputedCompany, demoId, demoShares]
  );

  const retiredCount = punchHistory.filter((p) => !p.active).length;
  const isAtHardCap = remainingPunches === 0;
  const showAddTile = !isAtHardCap || retiredCount > 0;
  const isColdStart = list.length === 0 && backendStatus !== 'connecting';

  return (
    <View className='bento-page'>
      {isColdStart ? (
        /* 第 0 分钟「1 秒拥有感」冷启动体验卡 */
        <View className='cold-card'>
          <View className='cold-head'>
            <View className='cold-head-copy'>
              <Text className='cold-kicker'>买股票就是买公司</Text>
              <Text className='cold-title'>如果今天你拥有一家好公司</Text>
            </View>
            <View
              className='cold-slot-pill'
              onClick={() => openSheet('__punch_card__')}
            >
              <Text className='cold-slot-pill-text'>
                {String(punchHistory.length).padStart(2, '0')} / {MAX_ACTIVE_SLOTS} 孔
              </Text>
            </View>
          </View>

          <View className='bento-seg is-compact'>
            {COLD_START_COMPANIES.map((opt) => (
              <View
                key={opt.id}
                className={`bento-seg-btn ${demoId === opt.id ? 'active' : ''}`}
                onClick={() => setDemoId(opt.id)}
              >
                <Text>{opt.label}</Text>
              </View>
            ))}
          </View>

          <View className='cold-shares-row'>
            {COLD_START_SHARES.map((sh) => (
              <View
                key={sh}
                className={`cold-share-pill ${demoShares === sh ? 'active' : ''}`}
                onClick={() => setDemoShares(sh)}
              >
                <Text>{sh} 股</Text>
              </View>
            ))}
          </View>

          <View className='cold-preview'>
            <View className='cold-preview-top'>
              <View className='co-icon-box'>
                <PixelCowIcon
                  companyId={demoCompany.id}
                  sector={resolvePixelCowSector(demoCompany.sector, demoCompany.physical.type)}
                  size={34}
                />
              </View>
              <View className='cold-preview-meta'>
                <Text className='cold-preview-name'>{demoCompany.name}</Text>
                <Text className='cold-preview-sub'>
                  模拟持有 {demoShares} 股 · 全力开工 {demoCompany.exclusiveSeconds.toFixed(1)} 秒/年
                </Text>
              </View>
            </View>
            <Text className='cold-output'>{formatOwnerOutputLine(demoCompany)}</Text>
            <View className='cold-div-row'>
              <Text className='cold-div-label'>年度归属参考派现</Text>
              <Text className='cold-div-val'>{fmtExact(demoCompany.dividend)}</Text>
            </View>
          </View>

          <View
            className='bento-btn is-dark is-block'
            onClick={() => openBuybackCatalog(demoId, demoShares)}
          >
            <Text>为它落第 {punchHistory.length + 1} 孔</Text>
          </View>
          <View
            className='cold-alt-link'
            onClick={() => openSheet('__company_catalog__')}
          >
            <Text className='cold-alt-text'>或检索全部 21 家严选实业名录 ›</Text>
          </View>
        </View>
      ) : (
        <>
          {/* 顶部修长通栏：终身二十孔物理硬卡（2×10 实体点阵，总账收归独立「年报」Tab） */}
          <View
            className='oak-banner-card'
            onClick={() => openSheet('__punch_card__')}
          >
            <View className='oak-banner-head'>
              <Text className='oak-banner-title'>终身二十孔</Text>
              <Text className='oak-banner-meta'>
                已落 {String(punchHistory.length).padStart(2, '0')}/{MAX_ACTIVE_SLOTS} 孔 ·{' '}
                {isAtHardCap ? '二十席已满' : `余 ${remainingPunches} 孔`}
              </Text>
            </View>
            <View className='micro-dots-2x10'>
              {Array.from({ length: MAX_ACTIVE_SLOTS }).map((_, idx) => {
                const rec = punchHistory[idx];
                const dotClass = rec ? (rec.active ? 'on' : 'retired') : '';
                return <View key={idx} className={`m-dot ${dotClass}`} />;
              })}
            </View>
          </View>

          {/* 名下实业积木区（主角回归实物产出，仅预警亮琥珀微点） */}
          <View className='sec-head'>
            <Text className='sec-title'>名下实业</Text>
            <Text className='sec-meta'>共 {companyCount} 家</Text>
          </View>

          <View className='co-grid'>
            {sortedList.map((item, idx) => {
              const isHero = idx === 0 && sortedList.length > 0;
              const isNew = justAddedId === item.id;
              const sectorKey = resolvePixelCowSector(item.sector, item.physical.type);
              const outputLine = formatOwnerOutputLine(item);
              const health = getCompanyHealthBrief(item.id, {
                healthStatus: item.healthStatus,
                dividendWarning: item.dividendWarning,
              });
              const sharesLabel = item.shares > 0 ? `${item.shares} 股` : '已占孔';

              if (isHero) {
                return (
                  <View
                    key={item.id}
                    className={`co-tile wide ${isNew ? 'just-added' : ''}`}
                    onClick={() => openSheet(item.id)}
                  >
                    <View className='co-icon-box'>
                      <PixelCowIcon companyId={item.id} sector={sectorKey} size={36} />
                    </View>
                    <View className='co-wide-body'>
                      <View className='co-top is-center'>
                        <Text className='co-wide-name'>{item.name}</Text>
                        <Text className='co-shares-pill'>{sharesLabel}</Text>
                      </View>
                      <Text className='co-output'>{outputLine}</Text>
                      {health.watch && (
                        <View className='co-watch'>
                          <View className='h-dot is-watch' />
                          <Text className='co-watch-text'>{health.text}</Text>
                        </View>
                      )}
                    </View>
                  </View>
                );
              }

              return (
                <View
                  key={item.id}
                  className={`co-tile ${isNew ? 'just-added' : ''}`}
                  onClick={() => openSheet(item.id)}
                >
                  <View className='co-top'>
                    <View className='co-icon-box'>
                      <PixelCowIcon companyId={item.id} sector={sectorKey} size={34} />
                    </View>
                    <Text className='co-shares-pill'>{sharesLabel}</Text>
                  </View>
                  <Text className='co-name'>{item.name}</Text>
                  <Text className='co-output'>{outputLine}</Text>
                  {health.watch && (
                    <View className='co-watch'>
                      <View className='h-dot is-watch' />
                      <Text className='co-watch-text'>{health.text}</Text>
                    </View>
                  )}
                </View>
              );
            })}

            {showAddTile && (
              <View
                className={`add-tile ${sortedList.length === 0 || (sortedList.length > 0 && (sortedList.length - 1) % 2 === 0) ? 'is-full' : ''}`}
                onClick={() => openSheet('__company_catalog__')}
              >
                <Text className='add-tile-plus'>+</Text>
                <Text className='add-tile-label'>
                  {isAtHardCap && retiredCount > 0 ? '买回空仓实业' : '打孔收录新实业'}
                </Text>
              </View>
            )}
          </View>
        </>
      )}

      {/* 版权页极简文字链 */}
      <View className='oak-footer-links'>
        <Text className='oak-footer-link' onClick={() => openSheet('__about_fund__')}>
          初心与思路
        </Text>
        <Text className='oak-footer-sep'>·</Text>
        <View className='oak-footer-link-wrap' onClick={() => openSheet('__about_feedback__')}>
          <Text className='oak-footer-link'>
            {unreadReplyCount > 0 ? '许愿 · 有回信' : '许愿与反馈'}
          </Text>
          {unreadReplyCount > 0 && <View className='oak-footer-unread-dot' />}
        </View>
        <Text className='oak-footer-sep'>·</Text>
        <Text className='oak-footer-link' onClick={() => openSheet('__about_compliance__')}>
          口径与底线
        </Text>
      </View>

      {/* 橡果种子落款 */}
      <View className='seed-foot'>
        <Image className='seed-foot-img' src={oaktreeSeedEmblem} mode='aspectFit' />
        <Text className='seed-foot-text'>一颗橡果 · 静待成林</Text>
      </View>
    </View>
  );
};
