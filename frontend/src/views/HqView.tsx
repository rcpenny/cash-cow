import React from 'react';
import { View, Text, Image } from '@tarojs/components';
import { ALL_CATALOG_IDS } from '@/domain/catalog';
import { fmtExact, getArchived2025List, getSignedDividend2026 } from '@/domain/calculator';
import { useGroupStore } from '@/store/GroupContext';
import emblemPng from '@/assets/cash-cow-emblem.png';

export const HqView: React.FC = () => {
  const {
    list,
    signedChecks,
    slotsExpanded,
    feedbackSent,
    openSheet,
    toggleExpandSlots,
    sendFeedback,
    resetDemoData,
  } = useGroupStore();

  const used = list.length;
  const maxSlots = slotsExpanded ? 10 : 4;
  const totalDiv2026 = list.reduce((s, c) => s + c.dividend, 0);
  const signed2026 = getSignedDividend2026(list, signedChecks);
  const archived2025 = getArchived2025List();
  const totalDiv2025 = archived2025.reduce((s, c) => s + c.dividend, 0);

  return (
    <View className='view active'>
      <View className='hq-stack'>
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

        {/* 2. 公司名录与持股记录 */}
        <View className='hq-card'>
          <View className='hq-section-title'>
            <Text className='hq-h3'>公司名录与持股记录</Text>
            <Text className='hq-tag'>严选 {ALL_CATALOG_IDS.length} 家</Text>
          </View>
          <View className='hq-fund-desc'>
            从现金牛严选名录里挑选新公司（含长江电力、中国神华、腾讯控股、伊利股份），或随时调整名下持股数与移除公司。
          </View>
          <View
            className='hq-feedback-btn'
            onClick={() => openSheet('__company_catalog__')}
          >
            <Text>
              打开公司名录（已持 {used} / {maxSlots} 格）
            </Text>
            <Text>›</Text>
          </View>
        </View>

        {/* 3. 展格扩容计划 */}
        <View className='hq-card hq-plan-card'>
          <View className='hq-head-row'>
            <View className='hq-brand-wrap'>
              <Image className='hq-emblem' src={emblemPng} mode='aspectFit' />
              <View>
                <View className='hq-kicker'>CASH COW HQ</View>
                <View className='hq-title'>展格扩容计划</View>
              </View>
            </View>
            <Text className={`hq-slot-badge ${slotsExpanded ? 'expanded' : ''}`}>
              {used} / {maxSlots} 展格
            </Text>
          </View>

          <View className='hq-slot-bar'>
            {Array.from({ length: 10 }).map((_, idx) => {
              const cls = idx < used ? 'filled' : idx < maxSlots ? 'unlocked' : 'locked';
              return <View className={`hq-slot-pip ${cls}`} key={idx} />;
            })}
          </View>

          <View className='hq-value-note'>
            默认免费提供 <Text className='bold'>4 个公司展格</Text>
            ，足够安放你的核心持仓。一次性买断即可永久扩容至{' '}
            <Text className='bold'>10 个展格</Text>
            ；这笔支持将买入优质高股息股权，用每年的永续分红来长期维护 CASH COW。
          </View>

          <View
            className={`hq-cta-btn ${slotsExpanded ? 'unlocked' : ''}`}
            onClick={() => toggleExpandSlots()}
          >
            {slotsExpanded
              ? '✓ 已扩容至 10 展格（演示模式 · 点击还原）'
              : '一次性买断 · 解锁 10 个展格（演示体验）'}
          </View>
        </View>

        {/* 4. CASH COW 运营基金 */}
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
          CASH COW · TARO + REACT + TS · BUY BUSINESSES, NOT TICKERS
        </View>
      </View>
    </View>
  );
};
