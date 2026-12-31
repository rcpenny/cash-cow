import React, { useMemo } from 'react';
import { View, Text, Image } from '@tarojs/components';
import { computeGroupSummary, fmtCompact, fmtExact } from '@/domain/calculator';
import { getFiveYearReturn } from '@/domain/shareholderReturn';
import { MAX_ACTIVE_SLOTS, useGroupStore } from '@/store/GroupContext';
import oaktreeEmblem from '@/assets/oaktree-club-emblem.png';

function computeHoldingDays(earliestDate?: string): number {
  if (!earliestDate) return 1;
  const start = new Date(`${earliestDate.replace(/\./g, '-').slice(0, 10)}T00:00:00`).getTime();
  if (Number.isNaN(start)) return 1;
  return Math.max(1, Math.floor((Date.now() - start) / 86400000) + 1);
}

function formatTotalWorkTime(totalSeconds: number): string {
  if (totalSeconds >= 3600) {
    return `${(totalSeconds / 3600).toFixed(1)} 小时/年`;
  }
  if (totalSeconds >= 60) {
    return `${(totalSeconds / 60).toFixed(1)} 分钟/年`;
  }
  return `${totalSeconds.toFixed(1)} 秒/年`;
}

export const ReportView: React.FC = () => {
  const { list, punchHistory, groupSummary, setActiveTab } = useGroupStore();

  const activeList = useMemo(
    () => list.filter((c) => c.shares > 0),
    [list]
  );

  const localSummary = useMemo(() => computeGroupSummary(activeList), [activeList]);
  const totalRevenue = groupSummary
    ? Number(groupSummary.summary.totalRevenueCny)
    : localSummary.totalRevenue;
  const totalNetProfit = groupSummary
    ? Number(groupSummary.summary.totalNetProfitCny)
    : localSummary.totalNetProfit;
  const totalOwnerEarnings = groupSummary
    ? Number(groupSummary.summary.totalOwnerEarningsCny)
    : localSummary.totalFCF;
  const totalDividend = groupSummary
    ? Number(groupSummary.summary.totalDividendCny)
    : localSummary.totalDividend;

  const grossMarginText = groupSummary
    ? groupSummary.summary.grossMarginPct !== null
      ? `${groupSummary.summary.grossMarginPct}%`
      : '--'
    : `${localSummary.grossMarginPct.toFixed(1)}%`;
  const netMarginText = groupSummary
    ? groupSummary.summary.netMarginPct !== null
      ? `${groupSummary.summary.netMarginPct}%`
      : '--'
    : `${localSummary.netMarginPct.toFixed(1)}%`;
  const payoutRatioText = groupSummary
    ? groupSummary.summary.payoutRatioPct !== null
      ? `${groupSummary.summary.payoutRatioPct}%`
      : '--'
    : `${localSummary.payoutRatioPct.toFixed(1)}%`;

  // 一分两半：分给你（现金分红） vs 留在公司（继续经营），保证百分比之和恒为 100%
  const retainedProfit = Math.max(0, totalNetProfit - totalDividend);
  const divRatioPct =
    totalNetProfit > 0 ? Math.min(100, Math.max(0, (totalDividend / totalNetProfit) * 100)) : 0;
  const retainedRatioPct = Math.max(0, 100 - divRatioPct);
  const divPctInt = Math.round(divRatioPct);
  const retainedPctInt = totalNetProfit > 0 ? Math.max(0, 100 - divPctInt) : 0;

  const earliestDate = punchHistory.length > 0 ? punchHistory[0].date : undefined;
  const holdingDays = groupSummary ? groupSummary.holdingDays : computeHoldingDays(earliestDate);
  const companyCount = activeList.length;

  const totalExclusiveSeconds = useMemo(
    () => activeList.reduce((acc, c) => acc + (c.exclusiveSeconds || 0), 0),
    [activeList]
  );

  const cancelBuybackCompanies = useMemo(
    () =>
      activeList.filter((c) => {
        const prof = getFiveYearReturn(c.id);
        return prof !== null && prof.fiveYearCancelBuyback > 0;
      }),
    [activeList]
  );

  const groupMetrics = [
    { label: '营业收入', value: fmtCompact(totalRevenue) },
    { label: '净利润', value: fmtCompact(totalNetProfit) },
    { label: '所有者盈余', value: fmtCompact(totalOwnerEarnings) },
    { label: '毛利率', value: grossMarginText },
    { label: '净利率', value: netMarginText },
    { label: '分红率', value: payoutRatioText },
  ];

  return (
    <View className='bento-page'>
      {activeList.length === 0 ? (
        <View className='tl-empty-card'>
          <Image className='tl-empty-emblem' src={oaktreeEmblem} mode='aspectFit' />
          <Text className='tl-empty-title'>你的私人控股集团尚未开张</Text>
          <Text className='tl-empty-sub'>
            前往「藏品」落孔收录第一家好公司后，这里会自动汇总你的透视盈余与集团合并体量。
          </Text>
          <View
            className='bento-btn is-dark'
            style={{ marginTop: '14px', padding: '10px 20px' }}
            onClick={() => setActiveTab('ledger')}
          >
            <Text>去收录第一家藏品</Text>
          </View>
        </View>
      ) : (
        <>
          {/* 块 1 · 今年替你赚了（一分两半：分给你 + 留在公司） */}
          <View className='report-hero-dark'>
            <View className='report-hero-top'>
              <Text className='dark-eyebrow'>
                {companyCount} 家公司 · 持有第 {holdingDays} 天
              </Text>
              <Text className='report-hero-tag'>今年替你赚了</Text>
            </View>
            <Text className='report-hero-val'>
              {totalNetProfit >= 1_000_000 ? fmtCompact(totalNetProfit) : fmtExact(totalNetProfit)}
            </Text>

            <View className='lookthrough-bar'>
              <View
                className='lookthrough-seg is-cash'
                style={{ width: `${Math.max(divRatioPct > 0 ? 4 : 0, divRatioPct)}%` }}
              />
              <View
                className='lookthrough-seg is-retained'
                style={{ width: `${Math.max(retainedRatioPct > 0 ? 4 : 0, retainedRatioPct)}%` }}
              />
            </View>

            <View className='lookthrough-split-grid'>
              <View className='lookthrough-split-cell'>
                <View className='lookthrough-label-row'>
                  <View className='lookthrough-dot is-cash' />
                  <Text className='lookthrough-k'>分给你</Text>
                </View>
                <Text className='lookthrough-v'>
                  {totalDividend >= 1_000_000 ? fmtCompact(totalDividend) : fmtExact(totalDividend)}
                </Text>
                <Text className='lookthrough-sub'>现金分红 · {divPctInt}%</Text>
              </View>

              <View className='lookthrough-split-cell'>
                <View className='lookthrough-label-row'>
                  <View className='lookthrough-dot is-retained' />
                  <Text className='lookthrough-k'>留在公司</Text>
                </View>
                <Text className='lookthrough-v'>
                  {retainedProfit >= 1_000_000
                    ? fmtCompact(retainedProfit)
                    : fmtExact(retainedProfit)}
                </Text>
                <Text className='lookthrough-sub'>继续经营 · {retainedPctInt}%</Text>
              </View>
            </View>
          </View>

          {/* 块 2 · 合并体量与集团财务（营收、利润、毛利率、净利率、所有者盈余、分红率） */}
          <View className='report-section-card'>
            <View className='report-section-head'>
              <View>
                <Text className='report-section-kicker'>我是企业主 · 近四季滚动</Text>
                <Text className='report-section-title'>集团合并体量</Text>
              </View>
              <Text className='report-section-badge'>
                运转 {formatTotalWorkTime(totalExclusiveSeconds)}
              </Text>
            </View>

            <View className='ledger-detail-grid'>
              {groupMetrics.map((m) => (
                <View className='ledger-metric-cell' key={m.label}>
                  <Text className='ledger-metric-k'>{m.label}</Text>
                  <Text className='ledger-metric-v'>{m.value}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* 块 3 · 坐等变厚（客观静持与注销回购事实） */}
          <View className='report-section-card'>
            <View className='report-section-head'>
              <View>
                <Text className='report-section-kicker'>时间与复利</Text>
                <Text className='report-section-title'>坐等变厚</Text>
              </View>
            </View>

            <View className='compound-grid'>
              <View className='compound-cell'>
                <Text className='compound-k'>累计静持</Text>
                <Text className='compound-v'>{holdingDays} 天</Text>
              </View>
              <View className='compound-cell'>
                <Text className='compound-k'>二十孔已落</Text>
                <Text className='compound-v'>
                  {punchHistory.length}/{MAX_ACTIVE_SLOTS}
                </Text>
              </View>
              <View className='compound-cell'>
                <Text className='compound-k'>注销回购</Text>
                <Text className='compound-v is-oak'>{cancelBuybackCompanies.length} 家</Text>
              </View>
            </View>
          </View>

          <Text className='sheet-disclaimer'>
            按当前持股与公开财报穿透汇总，不回溯历史、不预测未来，仅供实业拥有感记录。
          </Text>
        </>
      )}
    </View>
  );
};
