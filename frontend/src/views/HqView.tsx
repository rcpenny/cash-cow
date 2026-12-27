import React, { useEffect, useMemo, useState } from 'react';
import Taro from '@tarojs/taro';
import { View, Text, ScrollView } from '@tarojs/components';
import type { ComputedCompany } from '@/domain/types';
import {
  computeGroupSummary,
  fmtCompact,
  fmtExact,
} from '@/domain/calculator';
import { useGroupStore } from '@/store/GroupContext';
import { OWNER_QUOTES } from '@/domain/quotes';
import { MacTerminal } from '@/components/MacPrimitives';
import { PixelCowIcon, resolvePixelCowSector } from '@/components/PixelCowIcon';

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
    label: '实赚现金',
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
    formula: '预计年度派息 ÷ 集团 TTM 汇总净利润',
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

const CRT_PATTERN_CLASSES = [
  'pat-solid',
  'pat-hatch',
  'pat-dots',
  'pat-stripe',
  'pat-tint',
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
    punchHistory,
    groupSummary,
    openSheetId,
    unreadReplyCount,
    refreshUnreadReplies,
    openSheet,
  } = useGroupStore();

  const [rackProgress, setRackProgress] = useState<number>(0);
  const [rackScrollTarget, setRackScrollTarget] = useState<number | undefined>(undefined);
  const [shareOpen, setShareOpen] = useState<boolean>(false);
  const [copiedTelegraph, setCopiedTelegraph] = useState<boolean>(false);

  const holdingById = useMemo(() => {
    const map = new Map<string, (NonNullable<typeof groupSummary>['holdings'])[number]>();
    groupSummary?.holdings.forEach((h) => map.set(h.companyId, h));
    return map;
  }, [groupSummary]);

  const isFinancialHolding = (c: ComputedCompany): boolean => {
    const h = holdingById.get(c.id);
    if (h) return h.freeCashFlow === null;
    return (
      c.physical.type === 'bank' ||
      c.sector.includes('金融') ||
      c.sector.includes('银行') ||
      c.sector.includes('大行') ||
      c.sector.includes('保险')
    );
  };

  useEffect(() => {
    if (openSheetId !== null) return;
    void refreshUnreadReplies();
  }, [openSheetId, refreshUnreadReplies]);

  const localSummary = computeGroupSummary(list);
  const totalDiv2026 = groupSummary
    ? Number(groupSummary.summary.totalDividendCny)
    : localSummary.totalDividend;
  const monthlyDiv = groupSummary
    ? Number(groupSummary.summary.monthlyDividendCny)
    : totalDiv2026 / 12;
  const [activeTip, setActiveTip] = useState<string | null>(null);
  const [quoteIdx] = useState<number>(() =>
    Math.floor(Math.random() * OWNER_QUOTES.length)
  );
  const currentQuote = OWNER_QUOTES[quoteIdx] || OWNER_QUOTES[0];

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

  const handleCopyTelegraph = () => {
    const names = list.map((c, idx) => `${String(idx + 1).padStart(2, '0')} ${c.name}`).join('\n');
    const lines = [
      `[OAKTREE CLUB · 个人控股成绩单 // DAY ${String(holdingDays).padStart(3, '0')}]`,
      `在持实业：${companyCount} 家 · 覆盖 ${sectorEntries.length} 个行业`,
      `集团质量：毛利率 ${metricValues.grossMargin.text} · 净利率 ${metricValues.netMargin.text} · 分红率 ${metricValues.payoutRatio.text}`,
      '--- HOLDINGS ROSTER ---',
      names || '暂无在持实业',
      '---',
      '默认隐藏股数与金额 · 数据来自公开财报 · 非投资建议',
    ];
    const text = lines.join('\n');
    const markCopied = () => {
      setCopiedTelegraph(true);
      setTimeout(() => setCopiedTelegraph(false), 2000);
    };
    if (process.env.TARO_ENV === 'weapp') {
      Taro.setClipboardData({ data: text }).then(markCopied).catch(() => {});
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(markCopied)
        .catch(() => {
          Taro.setClipboardData({ data: text }).then(markCopied).catch(() => {});
        });
      return;
    }
    Taro.setClipboardData({ data: text }).then(markCopied).catch(() => {});
  };

  return (
    <View className='view active'>
      <View className='hq-stack'>
        {/* 1. 控股集团概览（全量财务总账一体化融入 Snow White CRT 显示屏） */}
        <View className='hero-card hq-summary-card' style={{ marginBottom: 0 }}>
          {/* 唯一一台 Snow White Apple CRT 总账终端（复用 MacTerminal 组件） */}
          <MacTerminal
            title='OAKTREE · 控股集团概览'
            badge={`DAY // ${String(holdingDays).padStart(3, '0')}`}
            isLedger
            style={{ marginTop: '4px', marginBottom: '20px' }}
          >
            <View className='hq-crt-metrics'>
              <View>
                <Text className='hq-crt-label'>预计年度派息</Text>
                <View className='hq-crt-amount'>{fmtExact(totalDiv2026)}</View>
                <View className='hq-crt-sub'>月均入账 {fmtExact(monthlyDiv)}</View>
              </View>
              <View className='hq-crt-right'>
                <Text className='hq-crt-days'>第 {holdingDays} 天</Text>
                <Text className='hq-crt-slogan'>
                  {groupStartedAt ? `启于 ${groupStartedAt}` : '时间站在你这边'}
                </Text>
              </View>
            </View>

            {/* 集团合并财务指标（TTM 口径，直接融入 CRT 屏幕） */}
            <View className='group-fin-ledger is-in-crt'>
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

            {/* 旗下实业构成（1984 Macintosh 1-bit 单色网格/斜纹比例条，原生融入 CRT 屏） */}
            <View className='hq-crt-sectors'>
              <View className='hq-crt-sectors-head'>
                <Text className='hq-crt-sectors-title'>旗下实业构成</Text>
                <Text className='hq-crt-sectors-count'>
                  共 {companyCount} 家 · {sectorEntries.length} 行业
                </Text>
              </View>
              {sectorEntries.length === 0 ? (
                <Text className='hq-crt-sectors-empty'>NO HOLDINGS RECORDED</Text>
              ) : (
                <>
                  <View className='crt-pattern-track'>
                    {sectorEntries.map(([sector, count], idx) => (
                      <View
                        className={`crt-pattern-seg ${CRT_PATTERN_CLASSES[idx % CRT_PATTERN_CLASSES.length]}`}
                        key={sector}
                        style={{ flexGrow: count }}
                      />
                    ))}
                  </View>
                  <View className='hq-crt-sectors-list'>
                    {sectorEntries.map(([sector, count], idx) => (
                      <View className='hq-crt-sector-item' key={sector}>
                        <View
                          className={`crt-pattern-swatch ${CRT_PATTERN_CLASSES[idx % CRT_PATTERN_CLASSES.length]}`}
                        />
                        <Text className='hq-crt-sector-name'>{sector}</Text>
                        <Text className='hq-crt-sector-num'>
                          {String(count).padStart(2, '0')}
                        </Text>
                      </View>
                    ))}
                  </View>
                </>
              )}
            </View>

            {/* 旗下在持实业明细（1984 等宽双线总账清单，金融业自动标注净利） */}
            {list.length > 0 && (
              <View className='hq-crt-roster'>
                <View className='hq-crt-roster-head'>
                  <Text className='hq-crt-roster-kicker'>&gt; HOLDINGS ROSTER</Text>
                  <Text className='hq-crt-roster-hint'>点行巡视</Text>
                </View>
                <View className='hq-crt-roster-list'>
                  {list.map((c, idx) => {
                    const isFin = isFinancialHolding(c);
                    const cashLabel = isFin ? '净利' : 'FCF';
                    const cashVal = isFin ? c.netProfit : c.freeCashFlow;
                    return (
                      <View
                        className='hq-crt-roster-row'
                        key={c.id}
                        onClick={() => openSheet(c.id)}
                      >
                        <View className='hq-crt-roster-left'>
                          <Text className='hq-crt-roster-idx'>
                            {String(idx + 1).padStart(2, '0')}
                          </Text>
                          <Text className='hq-crt-roster-name'>{c.name}</Text>
                        </View>
                        <Text className='hq-crt-roster-metrics'>
                          {cashLabel} {fmtCompact(cashVal)} · 分红 {fmtCompact(c.dividend)}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            <View className='hq-crt-market-strip'>
              <View className='hq-crt-market-quote'>
                「{currentQuote.text}」
                <View className='mac-cursor' />
              </View>
              <View className='hq-crt-market-meta'>
                <Text>
                  {currentQuote.author} · {currentQuote.source}
                </Text>
              </View>
            </View>
          </MacTerminal>
        </View>

        {/* 1B. 集团成绩单电报晒单卡入口（默认脱敏，仅展示木刻徽章与质量指标） */}
        {list.length > 0 && (
          <View className='hq-share-cta-wrap'>
            <View
              className='hq-share-btn'
              onClick={() => {
                setCopiedTelegraph(false);
                setShareOpen(true);
              }}
            >
              <Text className='hq-share-btn-text'>生成集团成绩单晒单卡</Text>
              <Text className='hq-share-btn-arrow'>→</Text>
            </View>
            <Text className='hq-share-privacy-note'>
              默认隐藏持股股数与金额，仅展示旗下木刻徽章与集团加权质量指标。
            </Text>
          </View>
        )}

        {/* 2. 横向可滑 3.5" 软盘架（左右居中箭头提示可横向滑动） */}
        <View className='mac-floppy-section'>
          <View
            className={`mac-floppy-nav is-prev ${rackProgress <= 0.05 ? 'is-edge' : ''}`}
            onClick={() => {
              setRackScrollTarget((prev) => (prev === 0 ? 0.01 : 0));
              setRackProgress(0);
            }}
          >
            <Text className='mac-floppy-nav-icon'>‹</Text>
          </View>

          <ScrollView
            className='mac-floppy-rack'
            scrollX
            enableFlex
            scrollWithAnimation
            scrollLeft={rackScrollTarget}
            showScrollbar={false}
            onScroll={(e) => {
              const detail = (e && e.detail) || {};
              const sl = Number(detail.scrollLeft) || 0;
              const sw = Number(detail.scrollWidth) || 0;
              const maxScroll = Math.max(40, sw - 290);
              const ratio = Math.max(0, Math.min(1, sl / maxScroll));
              setRackProgress(ratio);
            }}
          >
            <View className='mac-floppy-row'>
              <View className='mac-disk is-rack-item' onClick={() => openSheet('__about_fund__')}>
                <View className='mac-disk-shutter'>
                  <View className='mac-disk-shutter-slot' />
                </View>
                <View className='mac-disk-label'>
                  <View className='mac-disk-stripe is-red' />
                  <Text className='mac-disk-code'>DISK 01</Text>
                  <Text className='mac-disk-name'>初心与思路</Text>
                </View>
              </View>
              <View className='mac-disk is-rack-item' onClick={() => openSheet('__about_feedback__')}>
                <View className='mac-disk-shutter'>
                  <View className='mac-disk-shutter-slot' />
                </View>
                <View className='mac-disk-label'>
                  <View className='mac-disk-stripe is-green' />
                  <View className='mac-disk-code-row'>
                    <Text className='mac-disk-code'>DISK 02</Text>
                    {unreadReplyCount > 0 && <View className='mac-disk-unread-dot' />}
                  </View>
                  <Text className='mac-disk-name'>
                    {unreadReplyCount > 0 ? '许愿 · 有回信' : '许愿与反馈'}
                  </Text>
                </View>
              </View>
              <View className='mac-disk is-rack-item' onClick={() => openSheet('__about_compliance__')}>
                <View className='mac-disk-shutter'>
                  <View className='mac-disk-shutter-slot' />
                </View>
                <View className='mac-disk-label'>
                  <View className='mac-disk-stripe is-navy' />
                  <Text className='mac-disk-code'>DISK 03</Text>
                  <Text className='mac-disk-name'>口径与底线</Text>
                </View>
              </View>
            </View>
          </ScrollView>

          <View
            className={`mac-floppy-nav is-next ${rackProgress >= 0.95 ? 'is-edge' : ''}`}
            onClick={() => {
              setRackScrollTarget((prev) => (prev === 180 ? 180.01 : 180));
              setRackProgress(1);
            }}
          >
            <Text className='mac-floppy-nav-icon'>›</Text>
          </View>
        </View>
      </View>

      {/* 集团成绩单电报晒单卡弹窗（全程脱敏：零股数、零金额） */}
      {shareOpen && (
        <View
          className='sheet-backdrop'
          onClick={(e) => {
            if (e.target === e.currentTarget) setShareOpen(false);
          }}
        >
          <View className='sheet-panel'>
            <View className='sheet-grabber-wrap' onClick={() => setShareOpen(false)}>
              <View className='sheet-grabber' />
            </View>
            <View className='sheet-content'>
              <View className='sheet-header'>
                <View>
                  <View className='replay-kicker'>DISPATCH SHARE CARD</View>
                  <View className='sheet-title' style={{ marginTop: '6px' }}>
                    集团成绩单晒单卡
                  </View>
                </View>
                <View className='sheet-close-btn' onClick={() => setShareOpen(false)}>
                  ✕
                </View>
              </View>

              <MacTerminal
                title='OAKTREE · 个人控股成绩单'
                badge={`DAY // ${String(holdingDays).padStart(3, '0')}`}
                isLedger
                style={{ marginTop: '8px' }}
              >
                <View className='hq-share-card-meta'>
                  <View className='hq-share-card-stat'>
                    <Text className='hq-share-card-stat-k'>加权毛利率</Text>
                    <Text className='hq-share-card-stat-v'>{metricValues.grossMargin.text}</Text>
                  </View>
                  <View className='hq-share-card-stat'>
                    <Text className='hq-share-card-stat-k'>加权净利率</Text>
                    <Text className='hq-share-card-stat-v navy'>{metricValues.netMargin.text}</Text>
                  </View>
                  <View className='hq-share-card-stat'>
                    <Text className='hq-share-card-stat-k'>集团分红率</Text>
                    <Text className='hq-share-card-stat-v green'>{metricValues.payoutRatio.text}</Text>
                  </View>
                </View>

                <View className='hq-share-badges-wrap'>
                  <Text className='hq-share-badges-title'>
                    &gt; HOLDINGS BADGES ({companyCount} 家 · {sectorEntries.length} 行业)
                  </Text>
                  <View className='hq-share-badges-grid'>
                    {list.map((c) => {
                      const cowSector = resolvePixelCowSector(c.sector, c.physical.type);
                      return (
                        <View className='hq-share-badge-tile' key={c.id}>
                          <PixelCowIcon companyId={c.id} sector={cowSector} size={20} />
                          <Text className='hq-share-badge-name'>{c.name}</Text>
                        </View>
                      );
                    })}
                  </View>
                </View>

                <View className='hq-share-card-footer'>
                  <Text>
                    已隐藏持股股数与金额 · 公开财报数据 · 无官方关联 · 非投资建议 · 素材原创
                  </Text>
                </View>
              </MacTerminal>

              <View className='hq-share-actions'>
                <View className='hq-share-btn' onClick={handleCopyTelegraph}>
                  <Text className='hq-share-btn-text'>
                    {copiedTelegraph ? '✓ 已复制电报文字版' : '复制电报文字版'}
                  </Text>
                </View>
                <Text className='hq-share-privacy-note'>
                  可直接截屏保存这张 CRT 成绩单分享，或复制纯文本电报发送给好友。
                </Text>
              </View>
            </View>
          </View>
        </View>
      )}
    </View>
  );
};
