import React, { useState } from 'react';
import { View, Text } from '@tarojs/components';
import {
  computeGroupSummary,
  fmtCompact,
  fmtExact,
} from '@/domain/calculator';
import { useGroupStore } from '@/store/GroupContext';

interface MetricTipItem {
  key: string;
  label: string;
  formula: string;
  align: 'left' | 'center' | 'right';
}

const GROUP_METRIC_TIPS: MetricTipItem[] = [
  {
    key: 'revenue',
    label: '营业收入',
    formula: '按持股比例穿透，汇总名下公司 TTM（最近 4 个季度）营业收入',
    align: 'left',
  },
  {
    key: 'netProfit',
    label: '净利润',
    formula: '按持股比例穿透，汇总名下公司 TTM（最近 4 个季度）归母净利润',
    align: 'center',
  },
  {
    key: 'fcf',
    label: '所有者盈余',
    formula: '按持股比例穿透并折算 CNY：非金融取 TTM 自由现金流，金融行业取归母净利润',
    align: 'right',
  },
  {
    key: 'grossMargin',
    label: '毛利率',
    formula: '非金融公司 TTM 汇总毛利 ÷ 非金融公司 TTM 汇总营收（按持股加权）',
    align: 'left',
  },
  {
    key: 'netMargin',
    label: '净利率',
    formula: '集团 TTM 汇总净利润 ÷ 集团 TTM 汇总营业收入（按持股加权）',
    align: 'center',
  },
  {
    key: 'payoutRatio',
    label: '分红率',
    formula: '今年预计落袋分红 ÷ 集团 TTM 汇总净利润',
    align: 'right',
  },
];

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

const MR_MARKET_LINES = [
  '门外市场先生又在吆喝报价，你的实业照常运转',
  '任凭门外市场先生喊价，好生意照常为你创造现金流',
  '市场先生情绪多变，你的实业分红稳稳在路上',
];

function computeHoldingDays(earliestDate?: string): number {
  if (!earliestDate) return 1;
  const start = new Date(`${earliestDate}T00:00:00`).getTime();
  if (Number.isNaN(start)) return 1;
  const diffDays = Math.floor((Date.now() - start) / 86400000) + 1;
  return Math.max(1, diffDays);
}

export const HqView: React.FC = () => {
  const {
    list,
    noiseFiltered,
    punchHistory,
    groupSummary,
    toggleNoiseFilter,
    openSheet,
  } = useGroupStore();

  const localSummary = computeGroupSummary(list);
  const totalDiv2026 = groupSummary
    ? Number(groupSummary.summary.totalDividendCny)
    : localSummary.totalDividend;
  const monthlyDiv = groupSummary
    ? Number(groupSummary.summary.monthlyDividendCny)
    : totalDiv2026 / 12;
  const [activeTip, setActiveTip] = useState<string | null>(null);
  const [quoteIdx, setQuoteIdx] = useState<number>(() => new Date().getDate() % MR_MARKET_LINES.length);

  const metricValues: Record<string, { text: string; tone?: string }> = groupSummary
    ? {
        revenue: { text: fmtCompact(Number(groupSummary.summary.totalRevenueCny)) },
        netProfit: { text: fmtCompact(Number(groupSummary.summary.totalNetProfitCny)) },
        fcf: { text: fmtCompact(Number(groupSummary.summary.totalOwnerEarningsCny)), tone: 'navy' },
        grossMargin: {
          text:
            groupSummary.summary.grossMarginPct !== null
              ? `${groupSummary.summary.grossMarginPct}%`
              : '--',
        },
        netMargin: {
          text:
            groupSummary.summary.netMarginPct !== null
              ? `${groupSummary.summary.netMarginPct}%`
              : '--',
        },
        payoutRatio: {
          text:
            groupSummary.summary.payoutRatioPct !== null
              ? `${groupSummary.summary.payoutRatioPct}%`
              : '--',
          tone: 'green',
        },
      }
    : {
        revenue: { text: fmtCompact(localSummary.totalRevenue) },
        netProfit: { text: fmtCompact(localSummary.totalNetProfit) },
        fcf: { text: fmtCompact(localSummary.totalFCF), tone: 'navy' },
        grossMargin: { text: `${localSummary.grossMarginPct.toFixed(1)}%` },
        netMargin: { text: `${localSummary.netMarginPct.toFixed(1)}%` },
        payoutRatio: { text: `${localSummary.payoutRatioPct.toFixed(1)}%`, tone: 'green' },
      };

  const earliestDate = punchHistory.length > 0 ? punchHistory[0].date : undefined;
  const holdingDays = groupSummary ? groupSummary.holdingDays : computeHoldingDays(earliestDate);
  const groupStartedAt = groupSummary?.groupStartedAt;
  const companyCount = groupSummary ? groupSummary.companyCount : list.length;

  // 优先使用后端返回的 sectorBreakdown，离线时回退前端聚合
  const sectorEntries: Array<[string, number]> = groupSummary
    ? groupSummary.sectorBreakdown.map((item) => [item.sectorName, item.companyCount])
    : (() => {
        const sectorMap = new Map<string, number>();
        list.forEach((c) => {
          const macro = MACRO_SECTOR_MAP[c.sector] || c.sector;
          sectorMap.set(macro, (sectorMap.get(macro) || 0) + 1);
        });
        return Array.from(sectorMap.entries()).sort((a, b) => b[1] - a[1]);
      })();

  return (
    <View className='view active'>
      <View className='hq-stack'>
        {/* 1. 控股集团概览（个人控股集团经营总览） */}
        <View className='hero-card hq-summary-card' style={{ marginBottom: 0 }}>
          <View className='hq-kicker-row'>
            <View className='hq-kicker'>HOLDING GROUP SUMMARY</View>
            <View
              className={`noise-pill ${noiseFiltered ? 'active' : ''}`}
              style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
              onClick={toggleNoiseFilter}
            >
              <View className='noise-dot' />
              <Text>{noiseFiltered ? '已屏蔽市场先生' : '市场先生报价中'}</Text>
            </View>
          </View>
          <View className='hq-summary-title'>控股集团概览</View>

          {!noiseFiltered && (
            <View
              className='retro-crt-bezel'
              onClick={() => setQuoteIdx((i) => (i + 1) % MR_MARKET_LINES.length)}
            >
              <View className='retro-crt-recess'>
                <View className='retro-crt-screen'>
                  <View className='retro-crt-scanlines' />
                  <View className='retro-crt-head'>
                    <Text className='retro-crt-kicker'>CASH COW // MR. MARKET</Text>
                    <Text className='retro-crt-tag'>
                      NOTE // 0{(quoteIdx % MR_MARKET_LINES.length) + 1}
                    </Text>
                  </View>
                  <View className='retro-crt-rule' />
                  <View className='retro-crt-body'>
                    <Text className='retro-crt-quote'>
                      {MR_MARKET_LINES[quoteIdx % MR_MARKET_LINES.length]}
                    </Text>
                  </View>
                  <View className='retro-crt-foot'>
                    <Text>NOISE FILTER · OFF</Text>
                    <Text>轻点换一句 ›</Text>
                  </View>
                </View>
              </View>
              <View className='retro-crt-chin'>
                <View className='retro-crt-badge-wrap'>
                  <View className='retro-crt-badge' />
                </View>
                <View className='retro-crt-drives'>
                  <View className='retro-crt-slot'>
                    <View className='retro-crt-slit'>
                      <View className='retro-crt-notch' />
                    </View>
                  </View>
                  <View className='retro-crt-eject' />
                </View>
              </View>
              <View className='retro-crt-vents'>
                {Array.from({ length: 22 }).map((_, i) => (
                  <View className='retro-crt-vent' key={i} />
                ))}
              </View>
            </View>
          )}

          {/* 均衡双栏主指标带：左今年落袋 · 右控股陪伴天数 */}
          <View className='hq-hero-band'>
            <View className='hq-hero-band-left'>
              <Text className='hq-band-label'>今年落袋</Text>
              <View className='hq-band-amount'>{fmtExact(totalDiv2026)}</View>
              <View className='hq-band-sub'>月均入账 {fmtExact(monthlyDiv)}</View>
            </View>
            <View className='hq-hero-band-right'>
              <View className='hq-days-badge'>
                <Text>🌳</Text>
                <Text>
                  第 <Text className='hq-days-num'>{holdingDays}</Text> 天
                </Text>
              </View>
              <Text className='hq-days-slogan'>
                {groupStartedAt ? `集团启动于 ${groupStartedAt}` : '时间站在你这边'}
              </Text>
            </View>
          </View>

          {/* 集团合并财务指标（TTM 最近 4 个季度口径，悬停/点击 ? 查看计算方式） */}
          <View className='group-fin-ledger'>
            {GROUP_METRIC_TIPS.map((m) => {
              const val = metricValues[m.key];
              const isOpen = activeTip === m.key;
              return (
                <View
                  className='group-fin-cell'
                  key={m.key}
                  // @ts-ignore H5 hover tooltip
                  onMouseLeave={() => setActiveTip((curr) => (curr === m.key ? null : curr))}
                >
                  <View
                    className='group-fin-k-row'
                    // @ts-ignore H5 hover tooltip
                    onMouseEnter={() => setActiveTip(m.key)}
                    onClick={() => setActiveTip((curr) => (curr === m.key ? null : m.key))}
                  >
                    <Text className='group-fin-k'>{m.label}</Text>
                  </View>
                  <Text className={`group-fin-v ${val.tone || ''}`}>{val.text}</Text>
                  {isOpen && (
                    <View className={`group-fin-tooltip align-${m.align}`}>
                      <Text className='group-fin-tooltip-title'>{m.label} · TTM</Text>
                      <Text className='group-fin-tooltip-desc'>{m.formula}</Text>
                    </View>
                  )}
                </View>
              );
            })}
          </View>

          {/* 旗下实业动态行业分布（按真实行业精准归类） */}
          <View className='group-sectors-box'>
            <View className='group-sectors-head'>
              <Text className='group-sectors-title'>旗下实业构成</Text>
              <Text className='group-sectors-count'>
                共 {companyCount} 家 · {sectorEntries.length} 个行业
              </Text>
            </View>
            {sectorEntries.length === 0 ? (
              <Text className='group-sectors-empty'>暂未收录实业公司</Text>
            ) : (
              <View className='group-sectors-list'>
                {sectorEntries.map(([sector, count]) => (
                  <View className='group-sector-chip' key={sector}>
                    <Text className='group-sector-name'>{sector}</Text>
                    <Text className='group-sector-dot'>·</Text>
                    <Text className='group-sector-num'>{count}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>

        {/* 2. BRK 官网风极简页脚（App 元信息轻量收口，不打扰总部主视觉） */}
        <View className='hq-meta-footer'>
          <View className='hq-meta-kicker'>ABOUT CASH COW</View>
          <View className='hq-meta-list'>
            <View className='hq-meta-row' onClick={() => openSheet('__about_fund__')}>
              <Text className='hq-meta-label'>初心与思路</Text>
              <View className='hq-meta-right'>
                <Text className='hq-meta-sub'>用分红养活小奶牛</Text>
                <Text className='hq-meta-arrow'>›</Text>
              </View>
            </View>
            <View className='hq-meta-row' onClick={() => openSheet('__about_compliance__')}>
              <Text className='hq-meta-label'>口径与底线</Text>
              <View className='hq-meta-right'>
                <Text className='hq-meta-sub'>公开财报 · 不荐股</Text>
                <Text className='hq-meta-arrow'>›</Text>
              </View>
            </View>
            <View className='hq-meta-row' onClick={() => openSheet('__about_feedback__')}>
              <Text className='hq-meta-label'>许愿与反馈</Text>
              <View className='hq-meta-right'>
                <Text className='hq-meta-sub'>想收哪家 · 告诉我</Text>
                <Text className='hq-meta-arrow'>›</Text>
              </View>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
};
