import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, Image } from '@tarojs/components';
import type { ComputedCompany } from '@/domain/types';
import {
  computeGroupSummary,
  fmtCompact,
  fmtExact,
  formatOwnerOutputLine,
} from '@/domain/calculator';
import { MAX_ACTIVE_SLOTS, useGroupStore } from '@/store/GroupContext';
import { PixelCowIcon, resolvePixelCowSector } from '@/components/PixelCowIcon';
import oaktreeEmblem from '@/assets/oaktree-club-emblem.png';
import oaktreeSeedEmblem from '@/assets/oaktree-seed-emblem.png';

const MACRO_SECTOR_MAP: Record<string, string> = {
  高端白酒: '消费',
  浓香白酒: '消费',
  乳业牧场: '消费',
  零售金融: '金融',
  智能制造: '工业',
  水力发电: '能源',
  能源矿山: '能源',
  数字科技: '科技',
};

function computeHoldingDays(earliestDate?: string): number {
  if (!earliestDate) return 1;
  const start = new Date(`${earliestDate}T00:00:00`).getTime();
  if (Number.isNaN(start)) return 1;
  const diffDays = Math.floor((Date.now() - start) / 86400000) + 1;
  return Math.max(1, diffDays);
}

function formatQualityTag(c: ComputedCompany): string {
  const isFin =
    c.physical.type === 'bank' ||
    c.sector.includes('金融') ||
    c.sector.includes('银行') ||
    c.sector.includes('保险');
  if (isFin && c.roe !== undefined && c.roe !== null && c.roe > 0) {
    return `ROE ${Math.round(c.roe * 100)}%`;
  }
  if (c.roic !== undefined && c.roic !== null && c.roic > 0) {
    return `ROIC ${Math.round(c.roic * 100)}%`;
  }
  if (c.roe !== undefined && c.roe !== null && c.roe > 0) {
    return `ROE ${Math.round(c.roe * 100)}%`;
  }
  return c.sector;
}

function formatShortWarehouseItem(c: ComputedCompany): string {
  const val = Math.round(c.physicalVal);
  if (c.physical.type === 'bank') {
    return `¥${val.toLocaleString()}万${c.id === 'pingan' ? '保单' : '贷款'}`;
  }
  if (val >= 10000) {
    return `${(val / 10000).toFixed(1)}万${c.physical.shortUnit}${c.name.slice(0, 2)}`;
  }
  return `${val}${c.physical.shortUnit}${c.name.slice(0, 2)}`;
}

export const HomeView: React.FC = () => {
  const {
    list,
    punchHistory,
    remainingPunches,
    groupSummary,
    openSheetId,
    unreadReplyCount,
    justAddedId,
    refreshUnreadReplies,
    openSheet,
    setActiveTab,
  } = useGroupStore();

  const [ledgerExpanded, setLedgerExpanded] = useState(false);

  useEffect(() => {
    if (openSheetId !== null) return;
    void refreshUnreadReplies();
  }, [openSheetId, refreshUnreadReplies]);

  const localSummary = useMemo(() => computeGroupSummary(list), [list]);
  const totalDiv = groupSummary
    ? Number(groupSummary.summary.totalDividendCny)
    : localSummary.totalDividend;
  const monthlyDiv = groupSummary
    ? Number(groupSummary.summary.monthlyDividendCny)
    : totalDiv / 12;

  const earliestDate = punchHistory.length > 0 ? punchHistory[0].date : undefined;
  const holdingDays = groupSummary ? groupSummary.holdingDays : computeHoldingDays(earliestDate);
  const groupStartedAt = groupSummary?.groupStartedAt;
  const companyCount = groupSummary ? groupSummary.companyCount : list.length;

  const sectorEntries: Array<[string, number]> = useMemo(() => {
    if (groupSummary) {
      return groupSummary.sectorBreakdown.map((item) => [item.sectorName, item.companyCount]);
    }
    const sectorMap = new Map<string, number>();
    list.forEach((c) => {
      const macro = MACRO_SECTOR_MAP[c.sector] || c.sector;
      sectorMap.set(macro, (sectorMap.get(macro) || 0) + 1);
    });
    return Array.from(sectorMap.entries()).sort((a, b) => b[1] - a[1]);
  }, [groupSummary, list]);

  const ledgerMetrics = useMemo(() => {
    if (groupSummary) {
      return [
        { label: '营业收入', value: fmtCompact(Number(groupSummary.summary.totalRevenueCny)) },
        { label: '净利润', value: fmtCompact(Number(groupSummary.summary.totalNetProfitCny)) },
        { label: '实赚现金', value: fmtCompact(Number(groupSummary.summary.totalOwnerEarningsCny)) },
        {
          label: '毛利率',
          value: groupSummary.summary.grossMarginPct !== null ? `${groupSummary.summary.grossMarginPct}%` : '--',
        },
        {
          label: '净利率',
          value: groupSummary.summary.netMarginPct !== null ? `${groupSummary.summary.netMarginPct}%` : '--',
        },
        {
          label: '分红率',
          value: groupSummary.summary.payoutRatioPct !== null ? `${groupSummary.summary.payoutRatioPct}%` : '--',
        },
      ];
    }
    return [
      { label: '营业收入', value: fmtCompact(localSummary.totalRevenue) },
      { label: '净利润', value: fmtCompact(localSummary.totalNetProfit) },
      { label: '实赚现金', value: fmtCompact(localSummary.totalFCF) },
      { label: '毛利率', value: `${localSummary.grossMarginPct.toFixed(1)}%` },
      { label: '净利率', value: `${localSummary.netMarginPct.toFixed(1)}%` },
      { label: '分红率', value: `${localSummary.payoutRatioPct.toFixed(1)}%` },
    ];
  }, [groupSummary, localSummary]);

  // 按年度预计分红排序，让最高重仓作为全宽头卡展示
  const sortedList = useMemo(
    () => [...list].sort((a, b) => b.dividend - a.dividend),
    [list]
  );

  const warehousePreview = useMemo(() => {
    const active = sortedList.filter((c) => c.shares > 0);
    if (active.length === 0) return '收录公司后自动清点';
    return active.slice(0, 2).map(formatShortWarehouseItem).join(' · ');
  }, [sortedList]);

  const nextHoleIdx = punchHistory.length < MAX_ACTIVE_SLOTS ? punchHistory.length : -1;
  const retiredCount = punchHistory.filter((p) => !p.active).length;
  const isAtHardCap = remainingPunches === 0;
  const showAddTile = !isAtHardCap || retiredCount > 0;

  return (
    <View className='bento-page'>
      {/* 顶部 2×2 Bento 积木区 */}
      <View className='bento-top'>
        {/* 左上：深炭黑总账卡 */}
        <View
          className='b-tile dark'
          onClick={() => setLedgerExpanded((v) => !v)}
        >
          <View className='brand-row'>
            <Image className='brand-emblem-inv' src={oaktreeEmblem} mode='aspectFit' />
            <View className='brand-text-col'>
              <Text className='brand-name'>OAKTREE</Text>
              <Text className='mono-xs'>CLUB // {String(companyCount).padStart(2, '0')} CO.</Text>
            </View>
          </View>
          <Text className='big-val'>{fmtExact(totalDiv)}</Text>
          <View className='dark-tile-foot'>
            <Text className='sub-line'>年度参考派现 · 月均 {fmtExact(monthlyDiv)}</Text>
            <Text className='dark-expand-hint'>{ledgerExpanded ? '收起 ▴' : '明细 ▾'}</Text>
          </View>
        </View>

        {/* 右上：鼠尾草绿 20 SLOTS 实时微点阵卡 */}
        <View
          className='b-tile sage'
          onClick={() => openSheet('__punch_card__')}
        >
          <View className='sage-head'>
            <Text className='mono-xs sage-kicker'>20 SLOTS</Text>
            <Text className='sage-count'>
              {String(punchHistory.length).padStart(2, '0')}/{MAX_ACTIVE_SLOTS}
            </Text>
          </View>
          <View className='micro-dots'>
            {Array.from({ length: MAX_ACTIVE_SLOTS }).map((_, idx) => {
              const rec = punchHistory[idx];
              const cls = rec
                ? rec.active
                  ? 'on'
                  : 'retired'
                : idx === nextHoleIdx
                  ? 'next'
                  : '';
              return <View key={idx} className={`m-dot ${cls}`} />;
            })}
          </View>
          <Text className='sage-foot'>
            {nextHoleIdx >= 0 ? `第 ${nextHoleIdx + 1} 孔待播种` : '20 孔已全部落印'}
          </Text>
        </View>
      </View>

      {/* 可展开的完整集团财务明细抽屉 */}
      {ledgerExpanded && (
        <View className='b-tile ledger-detail-panel'>
          <View className='ledger-detail-head'>
            <Text className='mono-xs ledger-detail-kicker'>GROUP FINANCIALS // TTM</Text>
            <Text className='ledger-detail-sub'>
              共 {companyCount} 家 · {sectorEntries.length} 行业
            </Text>
          </View>
          <View className='ledger-detail-grid'>
            {ledgerMetrics.map((m) => (
              <View className='ledger-metric-cell' key={m.label}>
                <Text className='ledger-metric-k'>{m.label}</Text>
                <Text className='ledger-metric-v'>{m.value}</Text>
              </View>
            ))}
          </View>
          {sectorEntries.length > 0 && (
            <View className='ledger-sector-row'>
              {sectorEntries.map(([sector, cnt]) => (
                <View className='ledger-sector-pill' key={sector}>
                  <Text className='ledger-sector-name'>{sector}</Text>
                  <Text className='ledger-sector-cnt'>{cnt}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      )}

      {/* 中排 2 列积木：控股天数 + 仓库入口 */}
      <View className='bento-mid'>
        <View className='b-tile'>
          <View className='seed-row'>
            <View>
              <Text className='mono-xs'>HOLDING STREAK</Text>
              <Text className='streak-val'>{holdingDays} 天</Text>
            </View>
            <Image className='seed-emblem' src={oaktreeSeedEmblem} mode='aspectFit' />
          </View>
          <Text className='streak-sub'>
            {groupStartedAt ? `启于 ${groupStartedAt}` : '静持中'}
          </Text>
        </View>

        <View
          className='b-tile warm'
          onClick={() => setActiveTab('warehouse')}
        >
          <Text className='mono-xs warm-kicker'>WAREHOUSE</Text>
          <Text className='warm-title'>实业入库清点</Text>
          <Text className='warm-preview'>{warehousePreview}</Text>
        </View>
      </View>

      {/* 名下实业积木区 */}
      <View className='sec-head'>
        <Text className='sec-title'>名下实业积木</Text>
        <Text className='sec-meta'>ROIC · 归属分红</Text>
      </View>

      <View className='co-grid'>
        {sortedList.map((item, idx) => {
          const isHero = idx === 0 && sortedList.length > 0;
          const isNew = justAddedId === item.id;
          const sectorKey = resolvePixelCowSector(item.sector, item.physical.type);
          const qualityTag = formatQualityTag(item);
          const outputLine = formatOwnerOutputLine(item);

          if (isHero) {
            return (
              <View
                key={item.id}
                className={`co-tile wide ${isNew ? 'just-added' : ''}`}
                onClick={() => openSheet(item.id)}
              >
                <View className='co-icon-box is-lg'>
                  <PixelCowIcon companyId={item.id} sector={sectorKey} size={40} />
                </View>
                <View className='co-wide-body'>
                  <View className='co-wide-top'>
                    <Text className='co-wide-name'>{item.name}</Text>
                    <View className='co-pill'>
                      <Text>{qualityTag}</Text>
                    </View>
                  </View>
                  <Text className='co-out'>{outputLine}</Text>
                  <View className='co-wide-foot'>
                    <Text className='co-div is-lg'>{fmtExact(item.dividend)}</Text>
                    <Text className='co-sh'>
                      {item.shares > 0 ? `${item.shares}股` : '已占孔'}
                    </Text>
                  </View>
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
              <View>
                <View className='co-head'>
                  <View className='co-icon-box'>
                    <PixelCowIcon companyId={item.id} sector={sectorKey} size={34} />
                  </View>
                  <View className='co-pill'>
                    <Text>{qualityTag}</Text>
                  </View>
                </View>
                <Text className='co-name'>{item.name}</Text>
                <Text className='co-out'>{outputLine}</Text>
              </View>
              <View className='co-foot'>
                <Text className='co-div'>{fmtCompact(item.dividend)}</Text>
                <Text className='co-sh'>
                  {item.shares > 0 ? `${item.shares}股` : '已占孔'}
                </Text>
              </View>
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
    </View>
  );
};
