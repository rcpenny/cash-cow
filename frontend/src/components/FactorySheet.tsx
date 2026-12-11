import React, { useState } from 'react';
import { View, Text, Image, Slider } from '@tarojs/components';
import { ALL_CATALOG_IDS, COMPANIES, SCENE_META } from '@/domain/catalog';
import {
  computeCompanyWithShares,
  fmtExact,
  getArchived2025List,
  getSignedDividend2026,
} from '@/domain/calculator';
import type { ComputedCompany } from '@/domain/types';
import {
  PACK_PRICE_CNY,
  PACK_PUNCH_SIZE,
  useGroupStore,
} from '@/store/GroupContext';
import { renderScenicDioramaSVG } from '@/art/scenicDioramas';
import emblemPng from '@/assets/cash-cow-emblem.png';
import { ToyFigure } from './ToyFigure';

const InventoryRack: React.FC<{ c: ComputedCompany }> = ({ c }) => {
  const count = Math.max(1, Math.round(c.physicalVal));

  if (c.physical.type === 'wine-moutai' || c.physical.type === 'wine-wly') {
    const cls = c.physical.type === 'wine-moutai' ? 'moutai' : 'wly';
    const shown = Math.min(count, 42);
    const perRow = 14;
    const rows: number[] = [];
    for (let i = 0; i < shown; i += perRow) {
      rows.push(Math.min(perRow, shown - i));
    }
    return (
      <View className='clean-rack'>
        {rows.map((len, rIdx) => (
          <View className='rack-row' key={rIdx}>
            {Array.from({ length: len }).map((_, bIdx) => (
              <View className={`bottle-3d ${cls}`} key={bIdx} />
            ))}
            {rIdx === rows.length - 1 && count > shown && (
              <Text className='rack-more'>+{count - shown} 瓶</Text>
            )}
          </View>
        ))}
      </View>
    );
  }

  if (c.physical.type === 'appliance') {
    const shown = Math.min(count, 18);
    return (
      <View className='clean-rack'>
        <View className='ac-grid-clean'>
          {Array.from({ length: shown }).map((_, idx) => (
            <View className='ac-tile' key={idx}>
              <View className='ac-fan-clean' />
              <View className='ac-vents' />
            </View>
          ))}
        </View>
        {count > shown && (
          <View style={{ marginTop: '8px', textAlign: 'center' }}>
            <Text className='rack-more'>+ 另有 {count - shown} 台成品已发往全球</Text>
          </View>
        )}
      </View>
    );
  }

  if (
    c.physical.type === 'hydro' ||
    c.physical.type === 'energy' ||
    c.physical.type === 'tech-cloud' ||
    c.physical.type === 'dairy'
  ) {
    const iconMap = { hydro: '⚡', energy: '🚂', 'tech-cloud': '☁️', dairy: '🥛' };
    const labelMap = {
      hydro: '年度归属绿电产出',
      energy: '年度归属商品煤产出',
      'tech-cloud': '年度归属活跃连接',
      dairy: '年度归属纯奶产出',
    };
    return (
      <View className='clean-rack'>
        <View className='bank-clean-flow'>
          <View className='bank-box' style={{ flex: 1 }}>
            <Text className='bank-box-small'>
              {iconMap[c.physical.type]} {labelMap[c.physical.type]}
            </Text>
            <Text className='bank-box-strong'>
              {Math.round(c.physicalVal).toLocaleString()} {c.physical.shortUnit}
            </Text>
          </View>
        </View>
        <View className='rack-secondary-note'>
          {c.physical.secondaryText(c.physicalVal, c.ratio)}
        </View>
      </View>
    );
  }

  const deposits = Math.round((c.physical.depositsTotal || 0) * c.ratio);
  const loans = Math.round(c.physicalVal);
  return (
    <View className='clean-rack'>
      <View className='bank-clean-flow'>
        <View className='bank-box'>
          <Text className='bank-box-small'>归属吸收存款</Text>
          <Text className='bank-box-strong'>¥{deposits.toLocaleString()}万</Text>
        </View>
        <View className='bank-dots'>
          <View className='bank-dot' />
          <View className='bank-dot' />
          <View className='bank-dot' />
        </View>
        <View className='bank-box'>
          <Text className='bank-box-small'>归属发放贷款</Text>
          <Text className='bank-box-strong'>¥{loans.toLocaleString()}万</Text>
        </View>
      </View>
    </View>
  );
};

export const FactorySheet: React.FC = () => {
  const {
    openSheetId,
    closeSheet,
    order,
    list,
    holdings,
    signedChecks,
    punchHistory,
    totalPunchCapacity,
    remainingPunches,
    catalogCapWarning,
    buyPunchPack,
    addCompany,
    removeCompany,
    stepShares,
    setShares,
  } = useGroupStore();

  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  if (!openSheetId) return null;

  const renderBody = () => {
    // 1. 公司名录与持股记录
    if (openSheetId === '__company_catalog__') {
      const availableIds = ALL_CATALOG_IDS.filter((id) => !order.includes(id));

      return (
        <>
          <View className='sheet-header'>
            <View>
              <View className='replay-kicker'>
                PUNCH CARD · 已打 {punchHistory.length} / {totalPunchCapacity} 孔 · 余 {remainingPunches} 孔
              </View>
              <View className='sheet-title' style={{ marginTop: '2px' }}>
                公司名录与持股记录
              </View>
            </View>
            <View className='sheet-close-btn' onClick={closeSheet}>
              ✕
            </View>
          </View>

          {catalogCapWarning && (
            <View className='catalog-cap-alert'>
              <Text>{catalogCapWarning}</Text>
              <View className='catalog-cap-btn' onClick={buyPunchPack}>
                ¥{PACK_PRICE_CNY} 购买 {PACK_PUNCH_SIZE} 个卡槽（演示）
              </View>
            </View>
          )}

          <View className='catalog-block-head'>
            <Text>当前展柜中（{list.length} 家 · 支持增减股数或移除）</Text>
          </View>
          <View className='catalog-list'>
            {list.length === 0 ? (
              <View className='callout-box' style={{ marginTop: 0 }}>
                展柜暂时空着，从下方严选名录里挑几家好公司吧。
              </View>
            ) : (
              list.map((c) => (
                <View className='catalog-row' key={c.id}>
                  <View className='catalog-left'>
                    <View className='catalog-mini-toy'>
                      <ToyFigure id={c.id} showFx={false} />
                    </View>
                    <View>
                      <View className='catalog-name-line'>
                        <Text className='catalog-name'>{c.name}</Text>
                        <Text className='catalog-code'>{c.code}</Text>
                      </View>
                      <View className='catalog-desc'>
                        {c.sector} · 年落袋 {fmtExact(c.dividend)}
                      </View>
                    </View>
                  </View>
                  <View className='catalog-controls'>
                    <View className='catalog-stepper'>
                      <View className='catalog-step-btn' onClick={() => stepShares(c.id, -1)}>
                        −
                      </View>
                      <Text className='catalog-step-val'>{c.shares.toLocaleString()}</Text>
                      <View className='catalog-step-btn' onClick={() => stepShares(c.id, 1)}>
                        ＋
                      </View>
                    </View>
                    <View className='catalog-btn-remove' onClick={() => removeCompany(c.id)}>
                      移除
                    </View>
                  </View>
                </View>
              ))
            )}
          </View>

          <View className='catalog-block-head'>
            <Text>现金牛严选名录（还有 {availableIds.length} 家可添加）</Text>
          </View>
          <View className='catalog-list'>
            {availableIds.length === 0 ? (
              <View className='callout-box' style={{ marginTop: 0 }}>
                名录里的 8 家现金牛已全部在你的展柜中！
              </View>
            ) : (
              availableIds.map((id) => {
                const c = COMPANIES[id];
                const preview = computeCompanyWithShares(
                  id,
                  c.demoAddShares || c.defaultShares || c.stepShares
                );
                return (
                  <View className='catalog-row' key={id}>
                    <View className='catalog-left'>
                      <View className='catalog-mini-toy'>
                        <ToyFigure id={id} showFx={false} />
                      </View>
                      <View>
                        <View className='catalog-name-line'>
                          <Text className='catalog-name'>{c.name}</Text>
                          <Text className='catalog-code'>{c.code}</Text>
                        </View>
                        <View className='catalog-desc'>
                          {c.sector} · {preview.shares.toLocaleString()}股约{' '}
                          {Math.round(preview.physicalVal).toLocaleString()}
                          {c.physical.shortUnit}
                        </View>
                      </View>
                    </View>
                    <View className='catalog-controls'>
                      <View className='catalog-btn-add' onClick={() => addCompany(id)}>
                        ＋ 添加
                      </View>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        </>
      );
    }

    // 2. 历年致股东信（2026 进行中 / 2025 已封存）
    if (
      openSheetId === '__annual_letter_2026__' ||
      openSheetId === '__annual_letter_2025__'
    ) {
      const isLive = openSheetId === '__annual_letter_2026__';
      const year = isLive ? 2026 : 2025;
      const letterList = isLive ? list : getArchived2025List();
      const totalDiv = letterList.reduce((s, c) => s + c.dividend, 0);
      const signed2026 = isLive ? getSignedDividend2026(letterList, signedChecks) : totalDiv;
      const wineries = letterList.filter((c) => c.physical.type.startsWith('wine')).length;
      const banks = letterList.filter((c) => c.physical.type === 'bank').length;
      const others = letterList.length - wineries - banks;
      const totalChecks2025 = letterList.reduce((s, c) => s + c.payoutMonths.length, 0);

      return (
        <>
          <View className='sheet-header'>
            <View>
              <View className='replay-kicker'>CASH COW HQ · {year} ANNUAL LETTER</View>
              <View className='sheet-title' style={{ marginTop: '2px' }}>
                {year} 年度实业来信
              </View>
            </View>
            <View className='sheet-close-btn' onClick={closeSheet}>
              ✕
            </View>
          </View>

          <View className='replay-card letter-sheet-card'>
            <View className='letter-sheet-head'>
              <View className='letter-sheet-title-row'>
                <Text className='letter-salutation'>致个人控股集团持有者</Text>
                <Text className={`hq-seal-pill ${isLive ? 'live' : 'archived'}`}>
                  {isLive ? '2026 进行中' : '2025 已封存'}
                </Text>
              </View>
              <Image className='letter-emblem' src={emblemPng} mode='aspectFit' />
            </View>

            <View className='replay-p'>
              {isLive
                ? `2026 年正在进行中：你名下的 ${wineries} 座酒厂、${banks} 家银行、${others} 家其他实业预计全年带来 ${fmtExact(
                    totalDiv
                  )} 现金分红，目前已在「动态」页签收落袋 ${fmtExact(signed2026)}。`
                : `自 2025 年 1 月 1 日建仓首批 4 家公司以来，全年 ${totalChecks2025} 笔分红已全部确认落袋：无论市场先生在外面怎么喊价，你名下的 ${wineries} 座酒厂、${banks} 家银行、${others} 家其他实业全年踏实运转，一共为你带回 ${fmtExact(
                    totalDiv
                  )} 真金白银。`}
            </View>

            <View className='replay-list'>
              {letterList.map((c) => (
                <View className='replay-row' key={c.id}>
                  <View>
                    <View className='replay-row-strong'>{c.alias}</View>
                    <View className='replay-row-sub'>
                      {c.shares.toLocaleString()} 股 · {Math.round(c.physicalVal).toLocaleString()}{' '}
                      {c.physical.unitName}
                    </View>
                  </View>
                  <View style={{ textAlign: 'right' }}>
                    <View className='replay-row-strong'>{fmtExact(c.dividend)}</View>
                    <View className='replay-row-sub'>每赚1亿归你 ¥{c.per100M.toFixed(1)}</View>
                  </View>
                </View>
              ))}
            </View>

            <View className='callout-box' style={{ marginTop: 0, marginBottom: '12px' }}>
              {isLive
                ? '实时草稿：随你 2026 年的加仓调整与分红签收自动更新，年底封存为正式来信。'
                : '历史封存快照：按 2025 年 1 月 1 日建仓持仓计算并封存，不受 2026 年后续调仓影响。'}
            </View>

            <View className='replay-p replay-p-foot'>
              买股票，就是买公司。继续安心持有好生意，享受源源不断的现金流。
            </View>
            <View className='disclaimer-text letter-disclaimer'>
              免责声明：数据均来自上市公司公开披露财报，本工具仅用于个人资产记录与可视化展示，与所涉上市公司无任何官方关联或合作。
            </View>
          </View>
        </>
      );
    }

    // 3. 公司巡视实景 Sheet
    const c = computeCompanyWithShares(openSheetId, holdings[openSheetId] || 0);
    const maxBar = Math.max(c.revenue, c.netProfit, c.dividend, 1);
    const maxSlider = Math.max(
      (c.defaultShares || c.demoAddShares || c.stepShares * 5) * 3,
      c.shares + c.stepShares * 5
    );

    return (
      <>
        <View className='sheet-header'>
          <View>
            <View className='sheet-title'>{c.alias}</View>
            <View className='sheet-sub'>
              {c.name} · {c.code} · {c.sector}
            </View>
          </View>
          <View className='sheet-close-btn' onClick={closeSheet}>
            ✕
          </View>
        </View>

        {/* 3D 视差实景微缩风物舞台 */}
        <View className='diorama-3d-card'>
          <View
            className='diorama-stage scenic-stage'
            style={{ transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)` }}
            // @ts-ignore H5 mousemove parallax
            onMouseMove={(e: any) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -10;
              const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 12;
              setTilt({ rx, ry });
            }}
            onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
          >
            <View className='scenic-viewport'>
              {process.env.TARO_ENV === 'weapp' ? (
                <View
                  className='scenic-weapp-fallback'
                  style={{
                    background: `linear-gradient(135deg, ${c.color}22 0%, ${c.accent}44 100%)`,
                  }}
                >
                  <ToyFigure id={c.id} showFx={false} />
                </View>
              ) : (
                <div
                  className='scenic-svg-host'
                  dangerouslySetInnerHTML={{ __html: renderScenicDioramaSVG(c.id) }}
                />
              )}
              <View className='scenic-location-badge'>📍 {SCENE_META[c.id].location}</View>
            </View>
            <View className='scenic-footer-bar'>
              <View className='stage-output-pill'>
                {Math.round(c.physicalVal).toLocaleString()} {c.physical.unitName}
              </View>
              <View className='stage-sub-note'>
                {c.physical.secondaryText(c.physicalVal, c.ratio)}
              </View>
            </View>
          </View>
        </View>

        {/* 老板视角三联胶囊 */}
        <View className='equity-pills-grid'>
          <View className='eq-pill-card'>
            <Text className='eq-pill-small'>每赚 1 亿归你</Text>
            <Text className='eq-pill-strong'>¥{c.per100M.toFixed(1)}</Text>
          </View>
          <View className='eq-pill-card'>
            <Text className='eq-pill-small'>为你全力开工</Text>
            <Text className='eq-pill-strong'>{c.exclusiveSeconds.toFixed(1)} 秒/年</Text>
          </View>
          <View className='eq-pill-card'>
            <Text className='eq-pill-small'>今年上缴现金</Text>
            <Text className='eq-pill-strong'>{fmtExact(c.dividend)}</Text>
          </View>
        </View>

        {/* 实体库存陈列架 */}
        <View className='shelf-card'>
          <View className='shelf-card-head'>
            <Text className='shelf-card-title'>{c.physical.warehouseTitle}</Text>
            <Text className='shelf-card-count'>
              {Math.round(c.physicalVal).toLocaleString()} {c.physical.shortUnit}
            </Text>
          </View>
          <InventoryRack c={c} />
        </View>

        {/* 实时调仓滑块 */}
        <View className='slider-card'>
          <View className='slider-head'>
            <Text className='shelf-card-title'>假如再多买一点这家公司</Text>
            <Text className='shelf-card-count'>
              持有 {c.shares.toLocaleString()} 股 · 年落袋 {fmtExact(c.dividend)}
            </Text>
          </View>
          <Slider
            className='taro-share-slider'
            min={c.stepShares}
            max={maxSlider}
            step={c.stepShares}
            value={c.shares}
            activeColor='#1B4B84'
            backgroundColor='#E5E5EA'
            blockSize={22}
            onChanging={(e) => setShares(c.id, Number(e.detail.value))}
            onChange={(e) => setShares(c.id, Number(e.detail.value))}
          />
        </View>

        {/* 极简老板账本 */}
        <View className='shelf-card'>
          <View className='shelf-card-head'>
            <Text className='shelf-card-title'>这门生意今年干得咋样</Text>
            <Text className='section-meta'>经营账本</Text>
          </View>
          <View className='funnel-row'>
            <View className='funnel-meta'>
              <Text>今年帮咱卖出</Text>
              <Text className='bold'>{fmtExact(c.revenue)}</Text>
            </View>
            <View className='funnel-track'>
              <View className='funnel-fill fill-rev' style={{ width: `${(c.revenue / maxBar) * 100}%` }} />
            </View>
          </View>
          <View className='funnel-row'>
            <View className='funnel-meta'>
              <Text>扣完开销净赚</Text>
              <Text className='bold'>{fmtExact(c.netProfit)}</Text>
            </View>
            <View className='funnel-track'>
              <View className='funnel-fill fill-prof' style={{ width: `${(c.netProfit / maxBar) * 100}%` }} />
            </View>
          </View>
          <View className='funnel-row'>
            <View className='funnel-meta'>
              <Text>直接打进你口袋</Text>
              <Text className='bold' style={{ color: '#1B4B84' }}>
                {fmtExact(c.dividend)}
              </Text>
            </View>
            <View className='funnel-track'>
              <View className='funnel-fill fill-div' style={{ width: `${(c.dividend / maxBar) * 100}%` }} />
            </View>
          </View>
          <View className={`callout-box ${c.dividendWarning ? 'warn' : ''}`}>
            {c.dividendWarning ? '⚠️ ' : '✓ '}
            {c.dividendNote}
          </View>
        </View>

        <View className='disclaimer-text' style={{ textAlign: 'center', marginTop: '4px' }}>
          数据均来自上市公司公开披露财报，仅供个人记录参考，不构成投资建议，与所涉上市公司无任何官方关联。
        </View>
      </>
    );
  };

  return (
    <View
      className='sheet-backdrop'
      onClick={(e) => {
        if (e.target === e.currentTarget) closeSheet();
      }}
    >
      <View className='sheet-panel'>
        <View className='sheet-grabber-wrap' onClick={closeSheet}>
          <View className='sheet-grabber' />
        </View>
        <View className='sheet-content'>{renderBody()}</View>
      </View>
    </View>
  );
};
