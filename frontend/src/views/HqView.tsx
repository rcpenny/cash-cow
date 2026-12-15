import React from 'react';
import { View, Text, Image } from '@tarojs/components';
import {
  computeGroupSummary,
  fmtExact,
  getArchived2025List,
  getSignedDividend2026,
} from '@/domain/calculator';
import { useGroupStore } from '@/store/GroupContext';
import emblemPng from '@/assets/cash-cow-emblem.png';

export const HqView: React.FC = () => {
  const {
    list,
    noiseFiltered,
    signedChecks,
    feedbackSent,
    backendStatus,
    toggleNoiseFilter,
    openSheet,
    sendFeedback,
    resetDemoData,
  } = useGroupStore();

  const summary = computeGroupSummary(list);
  const totalDiv2026 = summary.totalDividend;
  const signed2026 = getSignedDividend2026(list, signedChecks);
  const archived2025 = getArchived2025List();
  const totalDiv2025 = archived2025.reduce((s, c) => s + c.dividend, 0);
  const wineries = list.filter((c) => c.physical.type.startsWith('wine')).length;
  const banks = list.filter((c) => c.physical.type === 'bank').length;
  const others = list.length - wineries - banks;
  const thirdLabel = others === 1 && list.some((c) => c.id === 'midea') ? '家电科技' : '其他实业';

  return (
    <View className='view active'>
      <View className='hq-stack'>
        {/* 0. 集团总账（个人控股集团经营总览） */}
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

          <View className='hero-main-split'>
            <View>
              <Text className='hero-label'>今年落袋</Text>
              <View className='hero-amount'>{fmtExact(totalDiv2026)}</View>
              <View className='hero-monthly'>平均每月自动入账 {fmtExact(totalDiv2026 / 12)}</View>
            </View>
            <Image className='hero-mascot' src={emblemPng} mode='aspectFit' />
          </View>

          {!noiseFiltered && (
            <View className='noise-toast'>
              市场先生今天在门外喊价 -0.42%，但你名下实业今年照常卖出 {fmtExact(summary.totalRevenue)}，留回 {fmtExact(summary.totalFCF)} 真金现金流。
            </View>
          )}

          {/* 集团合并财务指标（按持股比例实时换算） */}
          <View className='group-fin-grid'>
            <View className='group-fin-cell'>
              <Text className='group-fin-k'>营业收入</Text>
              <Text className='group-fin-v'>{fmtExact(summary.totalRevenue)}</Text>
            </View>
            <View className='group-fin-cell'>
              <Text className='group-fin-k'>净利润</Text>
              <Text className='group-fin-v'>{fmtExact(summary.totalNetProfit)}</Text>
            </View>
            <View className='group-fin-cell'>
              <Text className='group-fin-k'>自由现金流</Text>
              <Text className='group-fin-v navy'>{fmtExact(summary.totalFCF)}</Text>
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

          <View className='hero-stats-row'>
            <View className='hero-stat'>
              <Text className='stat-k'>旗下酒厂</Text>
              <Text className='stat-v'>{wineries} 座</Text>
            </View>
            <View className='stat-divider' />
            <View className='hero-stat'>
              <Text className='stat-k'>旗下银行</Text>
              <Text className='stat-v'>{banks} 家</Text>
            </View>
            <View className='stat-divider' />
            <View className='hero-stat'>
              <Text className='stat-k'>{thirdLabel}</Text>
              <Text className='stat-v'>{others} 家</Text>
            </View>
          </View>
        </View>

        {/* 1. 历年致股东信书架 */}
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

        {/* 2. CASH COW 运营基金 */}
        <View className='hq-card'>
          <View className='hq-section-title'>
            <Text className='hq-h3'>CASH COW 运营基金</Text>
            <Text className='hq-tag'>透明公示 · 筹备中</Text>
          </View>
          <View className='hq-fund-desc'>
            我们不想靠广告或卖会员焦虑赚钱。未来所有用户支持汇入「App 运营基金」，专门买入高股息公司，靠股息覆盖服务器、财报数据与日常维护。
          </View>
          <View className='hq-fund-metrics'>
            <View className='hq-metric-box'>
              <Text className='hq-metric-small'>目标年化股息率</Text>
              <Text className='hq-metric-strong'>约 5%</Text>
            </View>
            <View className='hq-metric-box'>
              <Text className='hq-metric-small'>当前基金状态</Text>
              <Text className='hq-metric-strong'>Taro 双端版</Text>
            </View>
          </View>
          <View className='hq-fund-progress'>
            <View className='hq-fund-progress-meta'>
              <Text>年度维护成本覆盖进度</Text>
              <Text className='bold'>正式上线后实时公示</Text>
            </View>
            <View className='hq-progress-track'>
              <View className='hq-progress-fill' style={{ width: '18%' }} />
            </View>
          </View>
        </View>

        {/* 5. 关于与合规声明 */}
        <View className='hq-card'>
          <View className='hq-section-title'>
            <Text className='hq-h3'>关于与合规声明</Text>
          </View>
          <View className='hq-compliance-list'>
            <View className='hq-compliance-item'>
              <Text className='hq-check-dot'>✓</Text>
              <Text>
                <Text className='bold'>不荐股、不提供投顾服务</Text>：不预测涨跌，不做任何买卖建议。
              </Text>
            </View>
            <View className='hq-compliance-item'>
              <Text className='hq-check-dot'>✓</Text>
              <Text>
                <Text className='bold'>不碰交易与资金</Text>：仅由用户手动记录持股，不接入券商账户。
              </Text>
            </View>
            <View className='hq-compliance-item'>
              <Text className='hq-check-dot'>✓</Text>
              <Text>
                <Text className='bold'>公开财报数据</Text>
                ：所有经营与分红数据均来自上市公司公开披露年报，与所涉公司无任何官方关联。
              </Text>
            </View>
          </View>

          <View className='hq-feedback-btn' onClick={sendFeedback}>
            <Text>意见反馈 / 许愿想收录的公司</Text>
            <Text>›</Text>
          </View>
          {feedbackSent && (
            <View className='hq-toast'>
              已收到你的反馈入口点击！正式版小程序将接入微信客服与公司许愿表单。
            </View>
          )}

          <View className='hq-reset-btn' onClick={resetDemoData}>
            重置本地演示数据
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
