import React, { useMemo } from 'react';
import { View, Text, Image } from '@tarojs/components';
import {
  computeGroupSummary,
  fmtCompact,
  fmtExact,
  formatOwnerOutputLine,
} from '@/domain/calculator';
import { getFiveYearReturn } from '@/domain/shareholderReturn';
import { MAX_ACTIVE_SLOTS, useGroupStore } from '@/store/GroupContext';
import { PixelCowIcon, resolvePixelCowSector } from '@/components/PixelCowIcon';
import oaktreeEmblem from '@/assets/oaktree-club-emblem.png';

function computeHoldingDays(earliestDate?: string): number {
  if (!earliestDate) return 1;
  const start = new Date(`${earliestDate.replace(/\./g, '-').slice(0, 10)}T00:00:00`).getTime();
  if (Number.isNaN(start)) return 1;
  return Math.max(1, Math.floor((Date.now() - start) / 86400000) + 1);
}

export const ReportView: React.FC = () => {
  const {
    list,
    punchHistory,
    groupSummary,
    openSheet,
    setActiveTab,
    getActivePunchInfo,
  } = useGroupStore();

  const activeList = useMemo(
    () => [...list].filter((c) => c.shares > 0).sort((a, b) => b.dividend - a.dividend),
    [list]
  );

  const localSummary = useMemo(() => computeGroupSummary(activeList), [activeList]);
  const totalRevenue = groupSummary
    ? Number(groupSummary.summary.totalRevenueCny)
    : localSummary.totalRevenue;
  const totalNetProfit = groupSummary
    ? Number(groupSummary.summary.totalNetProfitCny)
    : localSummary.totalNetProfit;
  const totalDividend = groupSummary
    ? Number(groupSummary.summary.totalDividendCny)
    : localSummary.totalDividend;
  const monthlyDividend = groupSummary
    ? Number(groupSummary.summary.monthlyDividendCny)
    : totalDividend / 12;

  const earliestDate = punchHistory.length > 0 ? punchHistory[0].date : undefined;
  const holdingDays = groupSummary ? groupSummary.holdingDays : computeHoldingDays(earliestDate);
  const companyCount = activeList.length;

  const dividendShares = useMemo(() => {
    const sum = activeList.reduce((acc, c) => acc + Math.max(0, c.dividend), 0);
    return activeList.map((c) => {
      const pct = sum > 0 ? (Math.max(0, c.dividend) / sum) * 100 : 0;
      return { company: c, pct };
    });
  }, [activeList]);

  const topOne = dividendShares[0];
  const topThreePct = dividendShares.slice(0, 3).reduce((acc, item) => acc + item.pct, 0);
  const isConcentrated = activeList.length >= 2 && topOne !== undefined && topOne.pct >= 50;

  const warningCompanies = useMemo(
    () => activeList.filter((c) => c.dividendWarning),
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

  return (
    <View className='bento-page'>
      <View className='tl-header'>
        <Text className='tl-title'>集团年报</Text>
        <Text className='tl-window'>按法定财报年度口径</Text>
      </View>

      {activeList.length === 0 ? (
        <View className='tl-empty-card'>
          <Image className='tl-empty-emblem' src={oaktreeEmblem} mode='aspectFit' />
          <Text className='tl-empty-title'>你的私人控股集团尚未开张</Text>
          <Text className='tl-empty-sub'>
            前往「实业」落孔收录第一家好公司后，这里会自动生成你的年度实物收成与集团年报。
          </Text>
          <View
            className='bento-btn is-dark'
            style={{ marginTop: '14px', padding: '10px 20px' }}
            onClick={() => setActiveTab('ledger')}
          >
            <Text>去收录第一家实业</Text>
          </View>
        </View>
      ) : (
        <>
          {/* 顶层油墨黑集团总账铭牌（全局唯一总分红位置） */}
          <View className='report-hero-dark'>
            <View className='report-hero-top'>
              <Text className='dark-eyebrow'>
                {companyCount} 家在持实业 · 静持第 {holdingDays} 天
              </Text>
              <Text className='report-hero-tag'>年度预计落袋</Text>
            </View>
            <Text className='report-hero-val'>
              {totalDividend >= 1_000_000 ? fmtCompact(totalDividend) : fmtExact(totalDividend)}
            </Text>
            <View className='report-hero-foot'>
              <Text className='sub-line'>
                折合月均{' '}
                {monthlyDividend >= 100_000
                  ? fmtCompact(monthlyDividend)
                  : fmtExact(monthlyDividend)}
              </Text>
              <Text className='report-hero-note'>生意按年长，不随日频波动</Text>
            </View>
          </View>

          {/* 维度 1 · 年度实物收成清单（去金额、不露财） */}
          <View className='report-section-card'>
            <View className='report-section-head'>
              <View>
                <Text className='report-section-kicker'>维度一 · 去金额收成单</Text>
                <Text className='report-section-title'>年度实物收成清单</Text>
              </View>
              <Text className='report-section-badge'>静持 {holdingDays} 天</Text>
            </View>

            <View className='harvest-list'>
              {activeList.map((c) => {
                const sectorKey = resolvePixelCowSector(c.sector, c.physical.type);
                const punchInfo = getActivePunchInfo(c.id);
                const holeTag = punchInfo
                  ? `#${String(punchInfo.holeNumber).padStart(2, '0')}`
                  : '';
                return (
                  <View
                    key={c.id}
                    className='harvest-row'
                    onClick={() => openSheet(c.id)}
                  >
                    <View className='co-icon-box is-sm'>
                      <PixelCowIcon companyId={c.id} sector={sectorKey} size={26} />
                    </View>
                    <View className='harvest-body'>
                      <View className='harvest-top'>
                        <Text className='harvest-name'>{c.name}</Text>
                        {holeTag && <Text className='harvest-hole'>{holeTag}</Text>}
                      </View>
                      <Text className='harvest-line'>{formatOwnerOutputLine(c)}</Text>
                    </View>
                  </View>
                );
              })}
            </View>

            <Text className='report-section-foot'>
              不露金额，只看名下实业今年替你干了多少实事
            </Text>
          </View>

          {/* 维度 2 · 现金落袋与断水风险 */}
          <View className='report-section-card'>
            <View className='report-section-head'>
              <View>
                <Text className='report-section-kicker'>维度二 · 现金流来源</Text>
                <Text className='report-section-title'>分红集中度与断水风险</Text>
              </View>
              {activeList.length >= 3 && (
                <Text className='report-section-badge'>
                  前 3 占 {topThreePct.toFixed(0)}%
                </Text>
              )}
            </View>

            <View className='concentration-list'>
              {dividendShares.map(({ company, pct }) => (
                <View
                  key={company.id}
                  className='concentration-row'
                  onClick={() => openSheet(company.id)}
                >
                  <View className='concentration-meta'>
                    <Text className='concentration-name'>{company.name}</Text>
                    <Text className='concentration-pct'>{pct.toFixed(1)}%</Text>
                  </View>
                  <View className='concentration-track'>
                    <View
                      className={`concentration-fill ${company.dividendWarning ? 'is-warn' : ''}`}
                      style={{ width: `${Math.max(2, Math.min(100, pct))}%` }}
                    />
                  </View>
                </View>
              ))}
            </View>

            {isConcentrated && topOne && (
              <View className='ledger-health-note is-warn'>
                <View className='h-dot is-watch' />
                <Text className='ledger-health-text is-warn'>
                  断水提醒：{topOne.company.name} 贡献了 {topOne.pct.toFixed(0)}% 分红，行业入冬时留意现金流缓冲。
                </Text>
              </View>
            )}

            {warningCompanies.length > 0 && (
              <View className='ledger-health-note is-warn'>
                <View className='h-dot is-watch' />
                <Text className='ledger-health-text is-warn'>
                  现金流关注：{warningCompanies.map((c) => c.name).join('、')} 当前存在分红预警，可点入档案跟踪。
                </Text>
              </View>
            )}
          </View>

          {/* 维度 3 · 坐等变厚（复利刻度） */}
          <View className='report-section-card'>
            <View className='report-section-head'>
              <View>
                <Text className='report-section-kicker'>维度三 · 时间与复利</Text>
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

            <View className='ledger-health-note'>
              <Text className='ledger-health-text'>
                {cancelBuybackCompanies.length > 0
                  ? `${cancelBuybackCompanies.map((c) => c.name).join('、')} 近 5 年持续实施注销式回购——一股未买，你在这些实业里的蛋糕份额也在悄悄变厚。`
                  : '在持实业主要通过现金分红回报股东；静心持有，把复利交给时间。'}
              </Text>
            </View>
          </View>

          {/* 维度 4 · 极简穿透合并账本（只留 3 个大数） */}
          <View className='report-section-card'>
            <View className='report-section-head'>
              <View>
                <Text className='report-section-kicker'>维度四 · 近四季滚动</Text>
                <Text className='report-section-title'>极简穿透合并账本</Text>
              </View>
            </View>

            <View className='owner-ledger-rows'>
              <View className='owner-ledger-row'>
                <Text className='owner-ledger-k'>归属总营业收入</Text>
                <Text className='owner-ledger-v'>{fmtCompact(totalRevenue)}</Text>
              </View>
              <View className='owner-ledger-row'>
                <Text className='owner-ledger-k'>归属总净利润</Text>
                <Text className='owner-ledger-v'>{fmtCompact(totalNetProfit)}</Text>
              </View>
              <View className='owner-ledger-row is-dividend'>
                <Text className='owner-ledger-k is-dividend'>归属总现金分红</Text>
                <Text className='owner-ledger-v is-dividend'>{fmtCompact(totalDividend)}</Text>
              </View>
            </View>
          </View>

          <Text className='sheet-disclaimer'>
            以上均按公开财报 TTM 与法定公告穿透换算，仅作实业拥有感记录，不构成投资建议。
          </Text>
        </>
      )}
    </View>
  );
};
