import React, { useMemo, useState } from 'react';
import { View, Text, Image } from '@tarojs/components';
import {
  computeGroupSummary,
  computeLookThroughSplit,
  fmtCompact,
  fmtExact,
  formatTotalWorkTime,
} from '@/domain/calculator';
import { getFiveYearReturn } from '@/domain/shareholderReturn';
import { MAX_ACTIVE_SLOTS, useGroupStore } from '@/store/GroupContext';
import oaktreeEmblem from '@/assets/oaktree-club-emblem.png';
import oaktreeSeedEmblem from '@/assets/oaktree-seed-emblem.png';

function computeHoldingDays(earliestDate?: string): number {
  if (!earliestDate) return 1;
  const start = new Date(`${earliestDate.replace(/\./g, '-').slice(0, 10)}T00:00:00`).getTime();
  if (Number.isNaN(start)) return 1;
  return Math.max(1, Math.floor((Date.now() - start) / 86400000) + 1);
}

const METRIC_EXPLAINS: Record<string, { title: string; desc: string }> = {
  rev: {
    title: '营业收入',
    desc: '过去四个季度，按你的持股比例折算，名下公司一共卖出了多少钱的货与服务。',
  },
  profit: {
    title: '净利润',
    desc: '扣掉所有成本、费用和税金后，账面上真正归属于你的年度利润。',
  },
  oe: {
    title: '所有者盈余',
    desc: '巴菲特最看重的“真金利润”——扣掉维持生意运转的必要投入后，真正归股东支配的现金（金融类以归母净利计）。',
  },
  gm: {
    title: '毛利率',
    desc: '卖货扣掉直接成本后留下的空间，越高通常说明生意的定价权与护城河越厚。',
  },
  nm: {
    title: '净利率',
    desc: '每卖出 100 元营收最终能落成净利润的比例，衡量集团整体的赚钱效率。',
  },
  payout: {
    title: '分红率',
    desc: '净利润中拿出来直接派发现金给股东的比例，一眼看清管理层对股东厚不厚道。',
  },
  work: {
    title: '全年运转时长',
    desc: '按你的持股比例折算，这批公司全年火力全开、专门为你一个人干活的累计时长。',
  },
};

export const ReportView: React.FC = () => {
  const { list, punchHistory, groupSummary, unreadReplyCount, openSheet, setActiveTab } =
    useGroupStore();
  const [activeMetricKey, setActiveMetricKey] = useState<string | null>(null);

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
  const { retainedProfit, divRatioPct, retainedRatioPct, divPctInt, retainedPctInt } =
    computeLookThroughSplit(totalNetProfit, totalDividend);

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
    { key: 'rev', label: '营业收入', value: fmtCompact(totalRevenue) },
    { key: 'profit', label: '净利润', value: fmtCompact(totalNetProfit) },
    { key: 'oe', label: '所有者盈余', value: fmtCompact(totalOwnerEarnings) },
    { key: 'gm', label: '毛利率', value: grossMarginText },
    { key: 'nm', label: '净利率', value: netMarginText },
    { key: 'payout', label: '分红率', value: payoutRatioText },
  ];

  const activeExplain = activeMetricKey ? METRIC_EXPLAINS[activeMetricKey] : null;
  const toggleMetricExplain = (key: string) => {
    setActiveMetricKey((prev) => (prev === key ? null : key));
  };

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
              <View
                className={`report-section-badge is-clickable ${activeMetricKey === 'work' ? 'is-active' : ''}`}
                onClick={() => toggleMetricExplain('work')}
              >
                <Text className='report-badge-dotted'>
                  运转 {formatTotalWorkTime(totalExclusiveSeconds)}
                </Text>
              </View>
            </View>

            {activeExplain && (
              <View className='metric-explain-box'>
                <View className='metric-explain-body'>
                  <Text className='metric-explain-title'>{activeExplain.title}：</Text>
                  <Text className='metric-explain-desc'>{activeExplain.desc}</Text>
                </View>
                <Text
                  className='metric-explain-close'
                  onClick={() => setActiveMetricKey(null)}
                >
                  ✕
                </Text>
              </View>
            )}

            <View className='ledger-detail-grid'>
              {groupMetrics.map((m) => {
                const isSelected = activeMetricKey === m.key;
                return (
                  <View
                    className={`ledger-metric-cell is-clickable ${isSelected ? 'is-active' : ''}`}
                    key={m.key}
                    onClick={() => toggleMetricExplain(m.key)}
                  >
                    <Text className={`ledger-metric-k is-dotted ${isSelected ? 'is-active' : ''}`}>
                      {m.label}
                    </Text>
                    <Text className='ledger-metric-v'>{m.value}</Text>
                  </View>
                );
              })}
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

      {/* 总部页底极简文字链（一屏直接可见） */}
      <View className='oak-footer-links is-compact'>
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
      <View className='seed-foot is-tight'>
        <Image className='seed-foot-img' src={oaktreeSeedEmblem} mode='aspectFit' />
        <Text className='seed-foot-text'>一颗橡果 · 静待成林</Text>
      </View>
    </View>
  );
};
