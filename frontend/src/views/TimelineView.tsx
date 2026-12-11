import React from 'react';
import { View, Text } from '@tarojs/components';
import { buildTimeline, fmtExact } from '@/domain/calculator';
import type { FeedFilter } from '@/domain/types';
import { useGroupStore } from '@/store/GroupContext';

const FILTERS: Array<{ key: FeedFilter; label: string }> = [
  { key: 'all', label: '全部' },
  { key: 'dividend', label: '分红' },
  { key: 'buyback', label: '回购' },
  { key: 'milestone', label: '大事件' },
];

export const TimelineView: React.FC = () => {
  const {
    list,
    signedChecks,
    signedBuybacks,
    readEvents,
    feedFilter,
    freshStampId,
    vaultAvailable,
    setFeedFilter,
    toggleSignCheck,
    toggleSignBuyback,
    toggleReadEvent,
    openSheet,
  } = useGroupStore();

  const summary = buildTimeline(list, signedChecks, signedBuybacks);
  const pct =
    summary.totalDividend > 0
      ? Math.round((summary.signedDividend / summary.totalDividend) * 100)
      : 0;
  const circumference = 213.6;
  const dashOffset = circumference * (1 - pct / 100);

  const filtered =
    feedFilter === 'all'
      ? summary.items
      : summary.items.filter((item) => item.type === feedFilter);

  return (
    <View className='view active'>
      <View className='treasury-hero'>
        <View className='treasury-ring-wrap'>
          <svg className='progress-ring' viewBox='0 0 80 80'>
            <circle className='ring-bg' cx='40' cy='40' r='34' />
            <circle
              className='ring-fg'
              cx='40'
              cy='40'
              r='34'
              style={{ strokeDashoffset: dashOffset }}
            />
          </svg>
          <View className='ring-center'>{pct}%</View>
        </View>
        <View>
          <View className='hero-label'>2026 年现金落袋进度</View>
          <View className='treasury-big'>{fmtExact(summary.signedDividend)}</View>
          <View className='hero-monthly'>
            旗下企业 2026 年预计上缴 {fmtExact(summary.totalDividend)}
          </View>
          {summary.buybackTotalCount > 0 && (
            <View className='treasury-buyback-note'>
              另有回购注销折算约 {fmtExact(summary.totalBuybackVal)}（已收下 {summary.buybackAckCount}/
              {summary.buybackTotalCount}）
            </View>
          )}
        </View>
      </View>

      {/* 奥马哈金库入口：把已签收分红拿去复投养新牛 / 替我买单 */}
      <View className='vault-banner' onClick={() => openSheet('__omaha_vault__')}>
        <View className='vault-banner-left'>
          <Text className='vault-banner-kicker'>OMAHA VAULT · 主动玩法</Text>
          <View className='vault-banner-title'>
            🏛️ 奥马哈金库 · 可支配 {fmtExact(vaultAvailable)}
          </View>
          <View className='vault-banner-sub'>
            拿落袋分红去「复投养新牛」或「实业替我买单」
          </View>
        </View>
        <View className='vault-banner-cta'>去分配 ›</View>
      </View>

      <View className='section-bar' style={{ marginBottom: '10px' }}>
        <Text className='section-h2'>集团经营时间线</Text>
        <Text className='section-meta'>按你的持仓实时计算</Text>
      </View>

      <View className='timeline-filter-bar'>
        {FILTERS.map((f) => (
          <View
            key={f.key}
            className={`filter-chip ${feedFilter === f.key ? 'active' : ''}`}
            onClick={() => setFeedFilter(f.key)}
          >
            {f.label}
          </View>
        ))}
      </View>

      <View className='timeline-feed'>
        {filtered.length === 0 ? (
          <View className='callout-box' style={{ marginTop: 0 }}>
            当前筛选下暂无企业动态。
          </View>
        ) : (
          filtered.map((item) => {
            if (item.type === 'dividend') {
              const isSigned = signedChecks.has(item.id);
              const isFresh = freshStampId === `div:${item.id}`;
              return (
                <View className='timeline-item' key={`div-${item.id}`}>
                  <View className='timeline-dot dividend' />
                  <View className='timeline-date'>{item.date} · 分红派息</View>
                  <View className={`pass-card ${isSigned ? 'signed' : ''}`}>
                    {isSigned && (
                      <View className={`ink-stamp dividend ${isFresh ? 'slam' : ''}`}>
                        <Text className='ink-stamp-main'>已落袋</Text>
                        <Text className='ink-stamp-sub'>CASH COW</Text>
                      </View>
                    )}
                    <View>
                      <Text className='pass-month'>
                        {item.month} · {item.label}
                      </Text>
                      <View className='pass-title'>
                        {item.alias}（{item.name}）
                      </View>
                      <View className='pass-amount'>{fmtExact(item.amount)}</View>
                    </View>
                    <View
                      className={`sign-btn ${isSigned ? 'signed' : ''}`}
                      onClick={() => toggleSignCheck(item.id)}
                    >
                      {isSigned ? '✓ 已签收' : '签收'}
                    </View>
                  </View>
                </View>
              );
            }

            if (item.type === 'buyback') {
              const isAck = signedBuybacks.has(item.id);
              const isFresh = freshStampId === `bb:${item.id}`;
              const bonusText =
                item.bonusShares >= 10
                  ? `${Math.round(item.bonusShares)} 股`
                  : `${item.bonusShares.toFixed(1)} 股`;
              return (
                <View className='timeline-item' key={`bb-${item.id}`}>
                  <View className='timeline-dot buyback' />
                  <View className='timeline-date'>{item.date} · 回购注销</View>
                  <View className={`pass-card buyback-card ${isAck ? 'signed' : ''}`}>
                    {isAck && (
                      <View className={`ink-stamp buyback ${isFresh ? 'slam' : ''}`}>
                        <Text className='ink-stamp-main'>已增厚</Text>
                        <Text className='ink-stamp-sub'>+{item.pct}%</Text>
                      </View>
                    )}
                    <View>
                      <Text className='buyback-pill'>
                        {item.name} · {item.label}
                      </Text>
                      <View className='buyback-headline'>
                        份额自动长大 <Text className='bold'>+{item.pct}%</Text> · 相当于免费多拿{' '}
                        <Text className='bold'>{bonusText}</Text>
                      </View>
                      <View className='buyback-sub'>
                        每赚1亿归你 ¥{item.beforePer100M.toFixed(1)} → ¥{item.afterPer100M.toFixed(1)} ·
                        折算回报约 {fmtExact(item.valueEq)}
                      </View>
                    </View>
                    <View
                      className={`buyback-btn ${isAck ? 'signed' : ''}`}
                      onClick={() => toggleSignBuyback(item.id)}
                    >
                      {isAck ? '✓ 已收下' : '收下增厚'}
                    </View>
                  </View>
                </View>
              );
            }

            const isRead = readEvents.has(item.id);
            return (
              <View className='timeline-item' key={`ms-${item.id}`}>
                <View className='timeline-dot milestone' />
                <View className='timeline-date'>{item.date} · 经营大事件</View>
                <View className={`milestone-card ${isRead ? 'read' : ''}`}>
                  <View>
                    <Text className='milestone-pill'>
                      {item.name} · {item.tag}
                    </Text>
                    <View className='milestone-title'>{item.title}</View>
                    <View className='milestone-summary'>{item.summary}</View>
                  </View>
                  <View
                    className={`milestone-btn ${isRead ? 'read' : ''}`}
                    onClick={() => toggleReadEvent(item.id)}
                  >
                    {isRead ? '✓ 已阅' : '已阅'}
                  </View>
                </View>
              </View>
            );
          })
        )}
      </View>
    </View>
  );
};
