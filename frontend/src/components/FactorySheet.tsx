import React, { useEffect, useState } from 'react';
import { View, Text, Slider, Input, Textarea } from '@tarojs/components';
import { apiRequest, ApiError } from '@/platform/request';
import { ALL_CATALOG_IDS, COMPANIES, SCENE_META } from '@/domain/catalog';
import {
  computeCompanyWithShares,
  fmtExact,
} from '@/domain/calculator';
import {
  DEMO_REINVEST_PRICE,
  POSTCARD_CATALOG,
  TRAVEL_CHARMS,
} from '@/domain/frogWorld';
import type { CompanyId, ComputedCompany } from '@/domain/types';
import {
  MAX_ACTIVE_SLOTS,
  PACK_PRICE_CNY,
  PACK_PUNCH_SIZE,
  useGroupStore,
} from '@/store/GroupContext';
import { renderScenicDioramaSVG } from '@/art/scenicDioramas';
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
    punchHistory,
    totalPunchCapacity,
    remainingPunches,
    catalogCapWarning,
    awayMap,
    postcards,
    selectedCharm,
    vaultAvailable,
    signedTotal2026,
    vaultSpent,
    lifeBills,
    feedbackSent,
    buyPunchPack,
    addCompany,
    removeCompany,
    getActivePunchInfo,
    stepShares,
    setShares,
    sendFeedback,
    setSelectedCharm,
    dispatchToyTrip,
    recallToyWithPostcard,
    markAllPostcardsRead,
    reinvestDividend,
    payLifeBill,
    addCustomBill,
    quickSignOneDividend,
    punchBusy,
  } = useGroupStore();

  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [vaultTab, setVaultTab] = useState<'reinvest' | 'bills'>('reinvest');
  const [reinvestTarget, setReinvestTarget] = useState<CompanyId>(order[0] || 'moutai');
  const [fbCategory, setFbCategory] = useState<'wishlist' | 'suggestion' | 'bug'>('wishlist');
  const [fbContent, setFbContent] = useState('');
  const [fbSubmitting, setFbSubmitting] = useState(false);
  const [fbMsg, setFbMsg] = useState<string | null>(null);
  const [fbError, setFbError] = useState<string | null>(null);
  const [reinvestPct, setReinvestPct] = useState<number>(100);
  const [vaultFeedback, setVaultFeedback] = useState<string>('');
  const [newBillTitle, setNewBillTitle] = useState<string>('');
  const [newBillAmount, setNewBillAmount] = useState<string>('');
  const [tripToast, setTripToast] = useState<string>('');
  const [pendingRemoveId, setPendingRemoveId] = useState<CompanyId | null>(null);
  const [pendingAddId, setPendingAddId] = useState<CompanyId | null>(null);
  const [addReason, setAddReason] = useState<string>('');
  const [catalogNotice, setCatalogNotice] = useState<string>('');

  useEffect(() => {
    if (openSheetId === '__postcard_mailbox__') {
      const t = setTimeout(() => markAllPostcardsRead(), 900);
      return () => clearTimeout(t);
    }
  }, [openSheetId, markAllPostcardsRead]);

  useEffect(() => {
    if (order.length > 0 && !order.includes(reinvestTarget)) {
      setReinvestTarget(order[0]);
    }
  }, [order, reinvestTarget]);

  if (!openSheetId) return null;

  const renderBody = () => {
    // 0A. 旅行青蛙式「实业明信片信箱 & 行囊出发台」
    if (openSheetId === '__postcard_mailbox__') {
      const awayIds = Object.keys(awayMap) as CompanyId[];
      const homeIds = order.filter((id) => !awayMap[id]);
      const uniqueCollected = new Set(postcards.map((p) => p.templateId)).size;

      return (
        <>
          <View className='sheet-header'>
            <View>
              <View className='replay-kicker'>
                POSTCARD MAILBOX · 图鉴 {uniqueCollected} / {POSTCARD_CATALOG.length}
              </View>
              <View className='sheet-title' style={{ marginTop: '6px' }}>
                📮 实业明信片信箱
              </View>
            </View>
            <View className='sheet-close-btn' onClick={closeSheet}>
              ✕
            </View>
          </View>

          {/* 行囊轻准备 + 主动派公仔出门 / 迎回 */}
          <View className='mailbox-dispatch-card'>
            <View className='mailbox-section-head'>
              <Text className='shelf-card-title'>🎒 给公仔塞点行囊干粮</Text>
              <Text className='section-meta'>影响明信片掉落</Text>
            </View>
            <View className='charm-row'>
              {TRAVEL_CHARMS.map((ch) => (
                <View
                  key={ch.id}
                  className={`charm-chip ${selectedCharm === ch.id ? 'active' : ''}`}
                  onClick={() => setSelectedCharm(ch.id)}
                >
                  <Text className='charm-emoji'>{ch.emoji}</Text>
                  <Text className='charm-name'>{ch.name}</Text>
                </View>
              ))}
            </View>
            <View className='charm-desc-line'>
              {TRAVEL_CHARMS.find((c) => c.id === selectedCharm)?.desc}
            </View>

            <View className='mailbox-action-row'>
              <View
                className={`mailbox-btn-primary ${homeIds.length === 0 ? 'disabled' : ''}`}
                onClick={() => {
                  const sent = dispatchToyTrip();
                  if (sent) {
                    setTripToast(`已派 ${COMPANIES[sent].name} 公仔背上行囊出门打工啦！`);
                  } else {
                    setTripToast('所有公仔都在外头打工啦，先迎一位回家吧～');
                  }
                }}
              >
                🧳 派一只公仔出门打工
              </View>
              {awayIds.length > 0 && (
                <View
                  className='mailbox-btn-recall'
                  onClick={() => {
                    const backId = awayIds[0];
                    const card = recallToyWithPostcard(backId);
                    const tpl = POSTCARD_CATALOG.find((t) => t.id === card?.templateId);
                    setTripToast(
                      `${COMPANIES[backId].name} 公仔凯旋回家，带回了「${tpl?.title || '新明信片'}」！`
                    );
                  }}
                >
                  🎁 迎回并收明信片 ({awayIds.length})
                </View>
              )}
            </View>
            {tripToast && <View className='hq-toast'>{tripToast}</View>}
          </View>

          {/* 已收到的实业明信片列表 */}
          <View className='catalog-block-head'>
            <Text>收到的实业明信片（{postcards.length} 封 · 含跨公司串门 SSR）</Text>
          </View>
          <View className='postcard-list'>
            {postcards.map((pc) => {
              const tpl = POSTCARD_CATALOG.find((t) => t.id === pc.templateId) || POSTCARD_CATALOG[0];
              return (
                <View className='postcard-item' key={pc.uid}>
                  <View className='postcard-art-band' style={{ background: tpl.bgGradient }}>
                    <View className='postcard-top-tags'>
                      <Text className={`postcard-rarity ${tpl.rarity.toLowerCase()}`}>
                        {tpl.rarity} · {tpl.stampText}
                      </Text>
                      {pc.isNew && <Text className='postcard-new-tag'>NEW</Text>}
                    </View>
                    <View className='postcard-toys-stage'>
                      {tpl.companies.map((cid) => (
                        <View className='postcard-toy-actor' key={cid}>
                          <ToyFigure id={cid} showFx={false} />
                        </View>
                      ))}
                    </View>
                    <Text className='postcard-scene-emoji'>{tpl.emojiScene}</Text>
                  </View>
                  <View className='postcard-body'>
                    <View className='postcard-title-row'>
                      <Text className='postcard-title'>{tpl.title}</Text>
                      <Text className='postcard-date'>{pc.receivedAt}</Text>
                    </View>
                    <View className='postcard-msg'>{tpl.message}</View>
                    <View className='postcard-foot'>
                      <Text>📍 {tpl.location}</Text>
                      {pc.charmUsed && <Text>行囊：{pc.charmUsed}</Text>}
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        </>
      );
    }

    // 0B. 「奥马哈金库」分红复投养新牛 & 实业替我买单沙盘
    if (openSheetId === '__omaha_vault__') {
      const targetCompany = computeCompanyWithShares(
        reinvestTarget,
        holdings[reinvestTarget] || 0
      );
      const spendAmt = Math.round((vaultAvailable * reinvestPct) / 100);
      const unitPrice = DEMO_REINVEST_PRICE[reinvestTarget] || 100;
      const estAddedShares = spendAmt > 0 ? Math.max(1, Math.round(spendAmt / unitPrice)) : 0;
      const afterComputed = computeCompanyWithShares(
        reinvestTarget,
        targetCompany.shares + estAddedShares
      );
      const extraDividend = afterComputed.dividend - targetCompany.dividend;
      const extraPhysical = afterComputed.physicalVal - targetCompany.physicalVal;

      return (
        <>
          <View className='sheet-header'>
            <View>
              <View className='replay-kicker'>OMAHA VAULT · 巴菲特资本配置</View>
              <View className='sheet-title' style={{ marginTop: '6px' }}>
                🏛️ 奥马哈金库
              </View>
            </View>
            <View className='sheet-close-btn' onClick={closeSheet}>
              ✕
            </View>
          </View>

          <View className='vault-balance-card'>
            <View className='vault-balance-row'>
              <View>
                <Text className='hero-label'>金库当前可支配分红</Text>
                <View className='vault-big-amt'>{fmtExact(vaultAvailable)}</View>
              </View>
              <View style={{ textAlign: 'right' }}>
                <Text className='hero-label'>2026 已签收 / 已配置</Text>
                <View className='vault-mini-meta'>
                  {fmtExact(signedTotal2026)} / {fmtExact(vaultSpent)}
                </View>
              </View>
            </View>
            {vaultAvailable <= 0 && (
              <View className='vault-empty-tip'>
                <Text>金库目前空空如也，先去「动态」签收分红，或点右侧一键签收体验：</Text>
                <View
                  className='vault-quick-sign-btn'
                  onClick={() => {
                    quickSignOneDividend();
                    setVaultFeedback('已签收一笔分红入库！现在可以开始复投或买单啦～');
                  }}
                >
                  一键签收 1 笔分红
                </View>
              </View>
            )}
          </View>

          <View className='vault-mode-tabs'>
            <View
              className={`vault-tab-btn ${vaultTab === 'reinvest' ? 'active' : ''}`}
              onClick={() => setVaultTab('reinvest')}
            >
              🐮 复投养新牛
            </View>
            <View
              className={`vault-tab-btn ${vaultTab === 'bills' ? 'active' : ''}`}
              onClick={() => setVaultTab('bills')}
            >
              🧾 实业替我买单
            </View>
          </View>

          {vaultFeedback && (
            <View className='hq-toast' style={{ marginBottom: '12px' }}>
              {vaultFeedback}
            </View>
          )}

          {vaultTab === 'reinvest' ? (
            <View className='shelf-card'>
              <View className='shelf-card-head'>
                <Text className='shelf-card-title'>把落袋分红投入哪家公司？</Text>
                <Text className='section-meta'>加仓不耗打孔卡</Text>
              </View>

              <View className='reinvest-chip-grid'>
                {list.map((c) => (
                  <View
                    key={c.id}
                    className={`reinvest-chip ${reinvestTarget === c.id ? 'active' : ''}`}
                    onClick={() => setReinvestTarget(c.id)}
                  >
                    <Text>{c.name}</Text>
                  </View>
                ))}
              </View>

              <View className='reinvest-pct-row'>
                {[25, 50, 100].map((pct) => (
                  <View
                    key={pct}
                    className={`pct-pill ${reinvestPct === pct ? 'active' : ''}`}
                    onClick={() => setReinvestPct(pct)}
                  >
                    投入 {pct}%（{fmtExact((vaultAvailable * pct) / 100)}）
                  </View>
                ))}
              </View>

              <View className='reinvest-preview-box'>
                <View className='reinvest-preview-line'>
                  预计增持 <Text className='bold-navy'>+{estAddedShares.toLocaleString()} 股</Text>{' '}
                  {targetCompany.name}（演示参考价 ¥{unitPrice}/股）
                </View>
                <View className='reinvest-preview-line'>
                  明年多拿分红 <Text className='bold'>+{fmtExact(extraDividend)}/年</Text> · 多产出约{' '}
                  <Text className='bold'>
                    +{Math.max(1, Math.round(extraPhysical)).toLocaleString()}{' '}
                    {targetCompany.physical.shortUnit}
                  </Text>
                </View>
              </View>

              <View
                className={`hq-cta-btn ${spendAmt <= 0 ? 'disabled' : ''}`}
                onClick={() => {
                  if (spendAmt <= 0) return;
                  const added = reinvestDividend(reinvestTarget, spendAmt);
                  if (added > 0) {
                    setVaultFeedback(
                      `🎉 复投成功！已用 ${fmtExact(spendAmt)} 为 ${targetCompany.name} 增持 +${added} 股，兔子生兔子启动！`
                    );
                  }
                }}
              >
                确认复投 · 滚大实业雪球
              </View>
            </View>
          ) : (
            <>
              <View className='bill-list'>
                {lifeBills.map((bill) => {
                  const pct = Math.min(100, Math.round((bill.paidAmount / bill.annualAmount) * 100));
                  const isPaid = bill.paidAmount >= bill.annualAmount;
                  const remain = Math.max(0, bill.annualAmount - bill.paidAmount);
                  return (
                    <View className={`bill-card ${isPaid ? 'paid' : ''}`} key={bill.id}>
                      {isPaid && (
                        <View className='bill-paid-stamp'>
                          <Text className='ink-stamp-main'>已买单</Text>
                          <Text className='ink-stamp-sub'>实业覆盖</Text>
                        </View>
                      )}
                      <View className='bill-top'>
                        <Text className='bill-title'>
                          {bill.emoji} {bill.title}
                        </Text>
                        <Text className='bill-amt'>{fmtExact(bill.annualAmount)}/年</Text>
                      </View>
                      <View className='hq-progress-track' style={{ margin: '8px 0' }}>
                        <View className='hq-progress-fill' style={{ width: `${pct}%` }} />
                      </View>
                      <View className='bill-foot'>
                        <Text className='bill-progress-txt'>
                          {isPaid
                            ? '🎉 已由旗下实业分红全额承包！'
                            : `已覆盖 ${fmtExact(bill.paidAmount)} · 还差 ${fmtExact(remain)}`}
                        </Text>
                        {!isPaid && (
                          <View
                            className={`bill-pay-btn ${vaultAvailable <= 0 ? 'disabled' : ''}`}
                            onClick={() => {
                              if (vaultAvailable <= 0) return;
                              if (payLifeBill(bill.id, order[0])) {
                                setVaultFeedback(`✅ 已用实业分红为「${bill.title}」买单！`);
                              }
                            }}
                          >
                            用分红买单
                          </View>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>

              <View className='shelf-card' style={{ marginTop: '12px' }}>
                <View className='shelf-card-head'>
                  <Text className='shelf-card-title'>＋ 添加我的生活账单</Text>
                </View>
                <View className='bill-form-row'>
                  <Input
                    className='bill-input'
                    placeholder='如：年度健身卡'
                    value={newBillTitle}
                    onInput={(e) => setNewBillTitle(e.detail.value)}
                  />
                  <Input
                    className='bill-input bill-input-amt'
                    type='number'
                    placeholder='年金额'
                    value={newBillAmount}
                    onInput={(e) => setNewBillAmount(e.detail.value)}
                  />
                  <View
                    className='catalog-btn-add'
                    onClick={() => {
                      const amt = Number(newBillAmount);
                      if (newBillTitle.trim() && amt > 0) {
                        addCustomBill(newBillTitle, amt);
                        setNewBillTitle('');
                        setNewBillAmount('');
                        setVaultFeedback(`已添加生活账单「${newBillTitle.trim()}」`);
                      }
                    }}
                  >
                    添加
                  </View>
                </View>
              </View>
            </>
          )}
        </>
      );
    }

    // 1. 公司名录与持股记录
    if (openSheetId === '__company_catalog__') {
      const availableIds = ALL_CATALOG_IDS.filter((id) => !order.includes(id));
      const pendingRemoveCompany = pendingRemoveId ? COMPANIES[pendingRemoveId] : null;
      const pendingRemovePunch = pendingRemoveId ? getActivePunchInfo(pendingRemoveId) : null;

      return (
        <>
          <View className='sheet-header'>
            <View>
              <View className='replay-kicker'>
                PUNCH CARD · 已打 {punchHistory.length} / {MAX_ACTIVE_SLOTS} 孔 · 已解锁 {totalPunchCapacity} · 可打 {remainingPunches}
              </View>
              <View className='sheet-title' style={{ marginTop: '6px' }}>
                公司名录与持股记录
              </View>
            </View>
            <View
              className='sheet-close-btn'
              onClick={() => {
                setPendingRemoveId(null);
                setPendingAddId(null);
                setCatalogNotice('');
                closeSheet();
              }}
            >
              ✕
            </View>
          </View>

          {catalogCapWarning && (
            <View className='catalog-cap-alert'>
              <Text>{catalogCapWarning}</Text>
              <View className='catalog-cap-btn' onClick={() => buyPunchPack()}>
                ¥{PACK_PRICE_CNY} 购买 {PACK_PUNCH_SIZE} 个卡槽（演示）
              </View>
            </View>
          )}

          {catalogNotice && (
            <View className='hq-toast' style={{ marginBottom: '12px' }}>
              {catalogNotice}
            </View>
          )}

          {/* 删旧二次确认面板（展示买入理由时间胶囊 + 10 分钟手滑撤销宽限期） */}
          {pendingRemoveCompany && (
            <View className='remove-confirm-card'>
              <View className='remove-confirm-head'>
                <View className='catalog-mini-toy'>
                  <ToyFigure id={pendingRemoveCompany.id} showFx={false} />
                </View>
                <View style={{ flex: 1 }}>
                  <View className='remove-confirm-title'>
                    告别「{pendingRemoveCompany.name}」之前，先看一眼打孔卡
                  </View>
                  <View className='remove-confirm-sub'>
                    {pendingRemovePunch
                      ? `第 ${String(pendingRemovePunch.holeNumber).padStart(2, '0')} 孔 · 录入于 ${pendingRemovePunch.record.date}`
                      : pendingRemoveCompany.code}
                  </View>
                </View>
              </View>

              {pendingRemovePunch?.record.reason && (
                <View className='remove-capsule-box'>
                  <Text className='remove-capsule-kicker'>🕰️ 当初写下的买入理由时间胶囊</Text>
                  <View className='remove-capsule-text'>
                    “{pendingRemovePunch.record.reason}”
                  </View>
                </View>
              )}

              <View className='remove-warning-text'>
                移出后展柜会腾出空位，但打孔卡上的
                <Text className='bold'>
                  第 {pendingRemovePunch ? String(pendingRemovePunch.holeNumber).padStart(2, '0') : '—'} 孔
                </Text>
                会永久留下「已移出」印记（<Text className='bold'>不返还打孔次数</Text>）。确定要告别这家实业吗？
              </View>

              {pendingRemovePunch?.canUndo && (
                <View
                  className={`remove-undo-btn ${punchBusy ? 'disabled' : ''}`}
                  onClick={async () => {
                    const ok = await removeCompany(pendingRemoveCompany.id, { undo: true });
                    if (ok) {
                      setCatalogNotice(
                        `已撤销「${pendingRemoveCompany.name}」的手滑录入，第 ${String(
                          pendingRemovePunch.holeNumber
                        ).padStart(2, '0')} 孔已退还！`
                      );
                      setPendingRemoveId(null);
                    }
                  }}
                >
                  ↩️ 10 分钟内误触撤销（退还该孔 · 剩 {pendingRemovePunch.undoMinutesLeft} 分钟）
                </View>
              )}

              <View className='remove-confirm-actions'>
                <View
                  className='remove-cancel-btn'
                  onClick={() => setPendingRemoveId(null)}
                >
                  再拿一拿
                </View>
                <View
                  className={`remove-final-btn ${punchBusy ? 'disabled' : ''}`}
                  onClick={async () => {
                    const ok = await removeCompany(pendingRemoveCompany.id, { undo: false });
                    if (ok) {
                      setCatalogNotice(
                        `已移出「${pendingRemoveCompany.name}」，打孔卡已保留“已移出”印记。`
                      );
                      setPendingRemoveId(null);
                    }
                  }}
                >
                  确认正式移出
                </View>
              </View>
            </View>
          )}

          <View className='catalog-block-head'>
            <Text>当前展柜中（{list.length} 家 · 加减股数不耗打孔卡）</Text>
          </View>
          <View className='catalog-list'>
            {list.length === 0 ? (
              <View className='callout-box' style={{ marginTop: 0 }}>
                展柜暂时空着，从下方严选名录里挑几家好公司吧。
              </View>
            ) : (
              list.map((c) => {
                const punchInfo = getActivePunchInfo(c.id);
                return (
                  <View className='catalog-row' key={c.id}>
                    <View className='catalog-left'>
                      <View className='catalog-mini-toy'>
                        <ToyFigure id={c.id} showFx={false} />
                      </View>
                      <View>
                        <View className='catalog-name-line'>
                          <Text className='catalog-name'>{c.name}</Text>
                          <Text className='catalog-code'>{c.code}</Text>
                          {punchInfo?.canUndo && (
                            <Text className='undo-grace-pill'>可撤销</Text>
                          )}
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
                      <View
                        className='catalog-btn-remove'
                        onClick={() => {
                          setPendingAddId(null);
                          setCatalogNotice('');
                          setPendingRemoveId(c.id);
                        }}
                      >
                        移除
                      </View>
                    </View>
                  </View>
                );
              })
            )}
          </View>

          <View className='catalog-block-head'>
            <Text>现金牛严选名录（还有 {availableIds.length} 家可打孔加入）</Text>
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
                const isExpanding = pendingAddId === id;
                return (
                  <View className='catalog-add-wrap' key={id}>
                    <View className='catalog-row'>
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
                        <View
                          className='catalog-btn-add'
                          onClick={() => {
                            setPendingRemoveId(null);
                            setCatalogNotice('');
                            if (isExpanding) {
                              setPendingAddId(null);
                            } else {
                              setPendingAddId(id);
                              setAddReason('');
                            }
                          }}
                        >
                          {isExpanding ? '收起' : '＋ 打孔'}
                        </View>
                      </View>
                    </View>
                    {isExpanding && (
                      <View className='catalog-punch-drawer'>
                        <Input
                          className='onboarding-capsule-input'
                          placeholder={`买入理由时间胶囊（选填）：为什么看好${c.name}？`}
                          value={addReason}
                          onInput={(e) => setAddReason(e.detail.value)}
                        />
                        <View className='catalog-punch-drawer-foot'>
                          <Text className='catalog-punch-hint'>
                            将消耗第 {String(punchHistory.length + 1).padStart(2, '0')} 孔 · 10 分钟内可撤
                          </Text>
                          <View
                            className={`catalog-btn-add ${punchBusy ? 'disabled' : ''}`}
                            onClick={async () => {
                              const ok = await addCompany(id, { reason: addReason });
                              if (ok) {
                                setPendingAddId(null);
                                setAddReason('');
                              }
                            }}
                          >
                            🔘 确认打孔入柜
                          </View>
                        </View>
                      </View>
                    )}
                  </View>
                );
              })
            )}
          </View>
        </>
      );
    }

    // 2B. 关于 CASH COW · 运营思路
    if (openSheetId === '__about_fund__') {
      return (
        <>
          <View className='sheet-header'>
            <View>
              <View className='replay-kicker'>OPERATING STRATEGY</View>
              <View className='sheet-title' style={{ marginTop: '6px' }}>
                CASH COW 运营思路
              </View>
            </View>
            <View className='sheet-close-btn' onClick={closeSheet}>
              ✕
            </View>
          </View>

          <View className='hq-sheet-body'>
            <View className='hq-section-title' style={{ marginBottom: '10px' }}>
              <Text className='hq-h3'>用好公司的分红，养活这头小奶牛</Text>
            </View>
            <View className='hq-fund-desc'>
              做 CASH COW 的初衷很简单：买股票就是买公司。把吵闹的“市场先生”关在门外，只看名下实业的真实产出与落袋现金，好公司才拿得住、睡得香。
            </View>
            <View className='hq-fund-desc' style={{ marginBottom: 0 }}>
              我们不塞广告，也不按月收“房租”。App 的收入会持续买入优质现金牛公司，把收入变成源源不断的分红——交服务器和 AI Token 成本，顺便给开发者发点“分红咖啡钱”，让小奶牛长久陪你走下去。
            </View>
          </View>
        </>
      );
    }

    // 2C. 数据口径与合规声明
    if (openSheetId === '__about_compliance__') {
      return (
        <>
          <View className='sheet-header'>
            <View>
              <View className='replay-kicker'>METHODOLOGY & STOP DOING LIST</View>
              <View className='sheet-title' style={{ marginTop: '6px' }}>
                计算口径 & 不为清单
              </View>
            </View>
            <View className='sheet-close-btn' onClick={closeSheet}>
              ✕
            </View>
          </View>

          <View className='hq-sheet-body'>
            <View className='hq-fund-desc'>
              所有数据取自上市公司公开财报，按「你的持股 ÷ 总股本」等比穿透，外币按最新汇率折成人民币。只做轻松好懂的企业主账本，保留两位小数。
            </View>
            <View className='hq-sheet-tint'>
              <View className='hq-compliance-list' style={{ marginBottom: 0 }}>
                <View className='hq-compliance-item'>
                  <Text className='hq-check-dot'>✓</Text>
                  <Text>
                    <Text className='bold'>不荐股，不猜涨跌</Text>：不预测股价，不给买卖建议，买哪家全凭老板自己眼光。
                  </Text>
                </View>
                <View className='hq-compliance-item'>
                  <Text className='hq-check-dot'>✓</Text>
                  <Text>
                    <Text className='bold'>不碰钱，不连券商</Text>：只记你手动填的股数，碰不到你的资金和交易账户。
                  </Text>
                </View>
                <View className='hq-compliance-item'>
                  <Text className='hq-check-dot'>✓</Text>
                  <Text>
                    <Text className='bold'>只用公开财报</Text>：所有经营与分红数据均来自公开披露，与所涉公司无任何官方关联。
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </>
      );
    }

    // 2D. 给 CASH COW 反馈
    if (openSheetId === '__about_feedback__') {
      return (
        <>
          <View className='sheet-header'>
            <View>
              <View className='replay-kicker'>WISHLIST & FEEDBACK</View>
              <View className='sheet-title' style={{ marginTop: '6px' }}>
                给 CASH COW 反馈
              </View>
            </View>
            <View className='sheet-close-btn' onClick={closeSheet}>
              ✕
            </View>
          </View>

          <View className='hq-sheet-body'>
            <View className='hq-fund-desc' style={{ marginBottom: '14px' }}>
              想收录哪家现金牛，或者有什么好玩点子？尽管扔过来，每人每天可提交 1 条。
            </View>

            <View className='hq-feedback-chips'>
              {(
                [
                  { id: 'wishlist', label: '许愿公司' },
                  { id: 'suggestion', label: '功能建议' },
                  { id: 'bug', label: '问题反馈' },
                ] as const
              ).map((item) => (
                <View
                  key={item.id}
                  className={`hq-feedback-chip${fbCategory === item.id ? ' is-active' : ''}`}
                  onClick={() => {
                    setFbCategory(item.id);
                    setFbError(null);
                  }}
                >
                  {item.label}
                </View>
              ))}
            </View>

            <View className='hq-feedback-box'>
              <View className='hq-feedback-slip-head'>
                <Text className='hq-feedback-slip-tag'>
                  {fbCategory === 'wishlist'
                    ? 'WISH SLIP · 许愿签'
                    : fbCategory === 'suggestion'
                      ? 'IDEA NOTE · 建议笺'
                      : 'ISSUE LOG · 故障单'}
                </Text>
                <Text className='hq-feedback-count'>{fbContent.length} / 500</Text>
              </View>
              <Textarea
                className='hq-feedback-textarea'
                value={fbContent}
                maxlength={500}
                placeholder={
                  fbCategory === 'wishlist'
                    ? '想收录哪家现金牛？写下名称或代码，比如：格力电器 000651'
                    : fbCategory === 'suggestion'
                      ? '有什么想改进或新增的功能？欢迎说说你的想法'
                      : '遇到了什么问题？简单描述一下操作步骤'
                }
                onInput={(e) => {
                  setFbContent(e.detail.value || '');
                  if (fbError) setFbError(null);
                }}
              />
            </View>

            <View
              className={`hq-feedback-submit${fbSubmitting ? ' is-disabled' : ''}`}
              onClick={async () => {
                if (fbSubmitting) return;
                const trimmed = fbContent.trim();
                if (!trimmed) {
                  setFbError('先写点内容再投递吧');
                  setFbMsg(null);
                  return;
                }
                setFbSubmitting(true);
                setFbError(null);
                setFbMsg(null);
                try {
                  await apiRequest({
                    path: '/api/v1/feedbacks',
                    method: 'POST',
                    data: { category: fbCategory, content: trimmed },
                  });
                  setFbContent('');
                  setFbMsg('已投入总部信箱，开发者喝着咖啡看');
                  sendFeedback();
                } catch (err) {
                  if (err instanceof ApiError && err.status === 429) {
                    setFbError('今天已经投递过啦，明天再来许愿吧~');
                  } else if (err instanceof ApiError) {
                    setFbError(err.message || '投递失败，请稍后重试');
                  } else {
                    setFbError('网络不太通畅，请确认后端已启动后再试');
                  }
                } finally {
                  setFbSubmitting(false);
                }
              }}
            >
              <Text>
                {fbSubmitting
                  ? '投递中...'
                  : fbCategory === 'wishlist'
                    ? '投递许愿签'
                    : fbCategory === 'suggestion'
                      ? '投递至总部信箱'
                      : '提交问题反馈'}
              </Text>
            </View>
            {fbError && (
              <View className='hq-toast hq-toast-error'>{fbError}</View>
            )}
            {(fbMsg || (!fbError && feedbackSent)) && (
              <View className='hq-toast'>
                {fbMsg || '已投入总部信箱，开发者喝着咖啡看'}
              </View>
            )}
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
