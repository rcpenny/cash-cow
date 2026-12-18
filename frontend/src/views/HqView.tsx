import React from 'react';
import { View, Text } from '@tarojs/components';
import {
  computeGroupSummary,
  fmtCompact,
  fmtExact,
  getArchived2025List,
  getSignedDividend2026,
} from '@/domain/calculator';
import { useGroupStore } from '@/store/GroupContext';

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
    signedChecks,
    punchHistory,
    backendStatus,
    toggleNoiseFilter,
    openSheet,
  } = useGroupStore();

  const summary = computeGroupSummary(list);
  const totalDiv2026 = summary.totalDividend;
  const signed2026 = getSignedDividend2026(list, signedChecks);
  const archived2025 = getArchived2025List();
  const totalDiv2025 = archived2025.reduce((s, c) => s + c.dividend, 0);

  const earliestDate = punchHistory.length > 0 ? punchHistory[0].date : undefined;
  const holdingDays = computeHoldingDays(earliestDate);

  // 按每家公司真实所属行业动态聚合，精准适配任意数量与类型
  const sectorMap = new Map<string, number>();
  list.forEach((c) => {
    sectorMap.set(c.sector, (sectorMap.get(c.sector) || 0) + 1);
  });
  const sectorEntries = Array.from(sectorMap.entries()).sort((a, b) => b[1] - a[1]);

  return (
    <View className='view active'>
      <View className='hq-stack'>
        {/* 1. 集团总账（个人控股集团经营总览） */}
        <View className='hero-card hq-summary-card' style={{ marginBottom: 0 }}>
          <View className='hero-top-row'>
            <View>
              <View className='hq-kicker'>HOLDING GROUP SUMMARY</View>
              <View className='hq-summary-title'>集团总账</View>
            </View>
            <View
              className={`noise-pill ${noiseFiltered ? 'active' : ''}`}
              style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
              onClick={toggleNoiseFilter}
            >
              <View className='noise-dot' />
              <Text>{noiseFiltered ? '已屏蔽市场先生' : '市场先生报价中'}</Text>
            </View>
          </View>

          <View className='hq-companion-strip'>
            <Text className='hq-companion-dot'>🌳</Text>
            <Text className='hq-companion-text'>
              控股经营第 <Text className='hq-companion-days'>{holdingDays}</Text> 天 · 时间站在你这边
            </Text>
          </View>

          <View className='hq-dividend-hero'>
            <Text className='hero-label'>今年落袋</Text>
            <View className='hero-amount'>{fmtExact(totalDiv2026)}</View>
            <View className='hero-monthly'>平均每月自动入账 {fmtExact(totalDiv2026 / 12)}</View>
          </View>

          {!noiseFiltered && (
            <View className='noise-toast'>
              市场先生今天在门外喊价 -0.42%，但你名下实业今年照常创造 {fmtCompact(summary.totalRevenue)} 营收与 {fmtCompact(summary.totalFCF)} 自由现金流。
            </View>
          )}

          {/* 集团合并财务指标（按持股比例实时换算，大额自动适配万/亿） */}
          <View className='group-fin-grid'>
            <View className='group-fin-cell'>
              <Text className='group-fin-k'>营业收入</Text>
              <Text className='group-fin-v'>{fmtCompact(summary.totalRevenue)}</Text>
            </View>
            <View className='group-fin-cell'>
              <Text className='group-fin-k'>净利润</Text>
              <Text className='group-fin-v'>{fmtCompact(summary.totalNetProfit)}</Text>
            </View>
            <View className='group-fin-cell'>
              <Text className='group-fin-k'>自由现金流</Text>
              <Text className='group-fin-v navy'>{fmtCompact(summary.totalFCF)}</Text>
            </View>
            <View className='group-fin-cell'>
              <Text className='group-fin-k'>毛利率</Text>
              <Text className='group-fin-v'>{summary.grossMarginPct.toFixed(1)}%</Text>
            </View>
            <View className='group-fin-cell'>
              <Text className='group-fin-k'>净利率</Text>
              <Text className='group-fin-v'>{summary.netMarginPct.toFixed(1)}%</Text>
            </View>
            <View className='group-fin-cell'>
              <Text className='group-fin-k'>分红率</Text>
              <Text className='group-fin-v green'>
                {summary.payoutRatioPct.toFixed(1)}%
              </Text>
            </View>
          </View>

          {/* 旗下实业动态行业分布（按真实行业精准归类） */}
          <View className='group-sectors-box'>
            <View className='group-sectors-head'>
              <Text className='group-sectors-title'>旗下实业构成</Text>
              <Text className='group-sectors-count'>
                共 {list.length} 家 · {sectorEntries.length} 个行业
              </Text>
            </View>
            {sectorEntries.length === 0 ? (
              <Text className='group-sectors-empty'>暂未收录实业公司</Text>
            ) : (
              <View className='group-sectors-list'>
                {sectorEntries.map(([sector, count]) => (
                  <View className='group-sector-chip' key={sector}>
                    <Text className='group-sector-name'>{sector}</Text>
                    <Text className='group-sector-num'>{count}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>

        {/* 2. 历年致股东信书架 */}
        <View className='hq-card hq-letter-card'>
          <View className='hq-letter-top'>
            <View>
              <View className='hq-kicker'>ANNUAL SHAREHOLDER LETTERS</View>
              <View className='hq-title'>历年实业来信</View>
              <View className='hq-letter-sub'>
                2025.01.01 建仓起逐年沉淀 · 像翻阅伯克希尔年报一样回顾实业复利
              </View>
            </View>
          </View>

          <View className='hq-letter-shelf'>
            <View
              className='hq-letter-row'
              onClick={() => openSheet('__annual_letter_2026__')}
            >
              <View className='hq-letter-row-main'>
                <View className='hq-letter-year-line'>
                  <Text className='hq-letter-year'>2026 年度来信</Text>
                  <Text className='hq-seal-pill live'>进行中</Text>
                </View>
                <View className='hq-letter-meta'>
                  已签收 <Text className='bold-navy'>{fmtExact(signed2026)}</Text> / 预计{' '}
                  {fmtExact(totalDiv2026)} · 随今年调仓与签收实时更新
                </View>
              </View>
              <Text className='hq-letter-arrow'>›</Text>
            </View>

            <View
              className='hq-letter-row'
              onClick={() => openSheet('__annual_letter_2025__')}
            >
              <View className='hq-letter-row-main'>
                <View className='hq-letter-year-line'>
                  <Text className='hq-letter-year'>2025 年度来信</Text>
                  <Text className='hq-seal-pill archived'>已封存</Text>
                </View>
                <View className='hq-letter-meta'>
                  2025.01.01 建仓 · 全年完整落袋{' '}
                  <Text className='bold-navy'>{fmtExact(totalDiv2025)}</Text>（历史快照）
                </View>
              </View>
              <Text className='hq-letter-arrow'>›</Text>
            </View>
          </View>
        </View>

        {/* 3. BRK 官网风极简页脚（App 元信息轻量收口，不打扰总部主视觉） */}
        <View className='hq-meta-footer'>
          <View className='hq-meta-kicker'>ABOUT CASH COW</View>
          <View className='hq-meta-list'>
            <View className='hq-meta-row' onClick={() => openSheet('__about_fund__')}>
              <Text className='hq-meta-label'>CASH COW 运营基金</Text>
              <View className='hq-meta-right'>
                <Text className='hq-meta-sub'>透明公示 · 筹备中</Text>
                <Text className='hq-meta-arrow'>›</Text>
              </View>
            </View>
            <View className='hq-meta-row' onClick={() => openSheet('__about_compliance__')}>
              <Text className='hq-meta-label'>数据口径与合规声明</Text>
              <View className='hq-meta-right'>
                <Text className='hq-meta-sub'>公开财报 · 不荐股</Text>
                <Text className='hq-meta-arrow'>›</Text>
              </View>
            </View>
            <View className='hq-meta-row' onClick={() => openSheet('__about_feedback__')}>
              <Text className='hq-meta-label'>开发者说 · 许愿公司与重置</Text>
              <View className='hq-meta-right'>
                <Text className='hq-meta-sub'>反馈 / 演示重置</Text>
                <Text className='hq-meta-arrow'>›</Text>
              </View>
            </View>
          </View>
        </View>

        <View className='hq-version-foot'>
          {backendStatus === 'online'
            ? '● GO 本地后端已连接 (127.0.0.1:8080) · 数据实时落盘'
            : '○ 离线演示模式（本地缓存） · 启动 backend/ 自动连接'}
        </View>
      </View>
    </View>
  );
};
