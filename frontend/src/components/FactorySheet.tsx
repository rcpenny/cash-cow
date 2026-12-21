import React, { useEffect, useState } from 'react';
import { View, Text, Input, Textarea } from '@tarojs/components';
import { apiRequest, ApiError } from '@/platform/request';
import { ALL_CATALOG_IDS, COMPANIES, SCENE_META } from '@/domain/catalog';
import { fmtExact } from '@/domain/calculator';
import { DEMO_REINVEST_PRICE } from '@/domain/frogWorld';
import type { BackendCompany, CompaniesCatalogResponse, CompanyId, ComputedCompany } from '@/domain/types';
import {
  MAX_ACTIVE_SLOTS,
  PACK_PRICE_CNY,
  PACK_PUNCH_SIZE,
  useGroupStore,
} from '@/store/GroupContext';
import { renderScenicDioramaSVG } from '@/art/scenicDioramas';
import { ToyFigure } from './ToyFigure';
import { MacButton, MacSegmented, MacStepper, MacTerminal } from './MacPrimitives';

const FEEDBACK_CATEGORY_OPTIONS = [
  { value: 'wishlist', label: '许愿公司' },
  { value: 'suggestion', label: '功能建议' },
  { value: 'bug', label: '问题反馈' },
] as const;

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
    catalogCompanies,
    getComputedCompany,
    punchHistory,
    totalPunchCapacity,
    remainingPunches,
    catalogCapWarning,
    vaultAvailable,
    signedTotal2026,
    vaultSpent,
    lifeBills,
    feedbackSent,
    buyPunchPack,
    addCompany,
    removeCompany,
    getActivePunchInfo,
    saveShares,
    openSheet,
    sendFeedback,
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
  const [pendingAddId, setPendingAddId] = useState<CompanyId | null>(null);
  const [addSharesText, setAddSharesText] = useState<string>('');
  const [addReason, setAddReason] = useState<string>('');
  const [catalogNotice, setCatalogNotice] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<BackendCompany[]>([]);
  const [searching, setSearching] = useState<boolean>(false);
  const [editingShares, setEditingShares] = useState<boolean>(false);
  const [draftShares, setDraftShares] = useState<string>('');
  const [confirmingClear, setConfirmingClear] = useState<boolean>(false);
  const [shareNotice, setShareNotice] = useState<string>('');

  useEffect(() => {
    setEditingShares(false);
    setConfirmingClear(false);
    setShareNotice('');
    if (openSheetId && openSheetId in COMPANIES) {
      setDraftShares(String(holdings[openSheetId as CompanyId] || 0));
    }
    if (openSheetId !== '__company_catalog__') {
      setPendingAddId(null);
      setAddSharesText('');
      setAddReason('');
      setSearchQuery('');
      setSearchResults([]);
      setCatalogNotice('');
    }
  }, [openSheetId]);

  useEffect(() => {
    if (openSheetId !== '__company_catalog__') return;
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      setSearching(false);
      return;
    }
    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(() => {
      apiRequest<CompaniesCatalogResponse>({
        path: `/api/v1/companies?q=${encodeURIComponent(q)}&limit=20`,
        method: 'GET',
      })
        .then((res) => {
          if (cancelled) return;
          const items = Array.isArray(res?.companies)
            ? res.companies.filter((c) => c.id in COMPANIES)
            : [];
          setSearchResults(items);
        })
        .catch(() => {
          if (!cancelled) setSearchResults([]);
        })
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [openSheetId, searchQuery]);

  useEffect(() => {
    if (order.length > 0 && !order.includes(reinvestTarget)) {
      setReinvestTarget(order[0]);
    }
  }, [order, reinvestTarget]);

  if (!openSheetId) return null;

  const renderBody = () => {
    // 0B. 「奥马哈金库」分红复投养新牛 & 实业替我买单沙盘
    if (openSheetId === '__omaha_vault__') {
      const targetCompany = getComputedCompany(reinvestTarget);
      const spendAmt = Math.round((vaultAvailable * reinvestPct) / 100);
      const unitPrice = DEMO_REINVEST_PRICE[reinvestTarget] || 100;
      const estAddedShares = spendAmt > 0 ? Math.max(1, Math.round(spendAmt / unitPrice)) : 0;
      const afterComputed = getComputedCompany(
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

    // 1. MacTerminal 命令行搜索与打孔 Picker（输入指令 -> 一行或多行终端输出）
    if (openSheetId === '__company_catalog__') {
      const trimmedQuery = searchQuery.trim();
      const emptyPunchedIds: CompanyId[] = punchHistory
        .filter((rec) => !order.includes(rec.companyId))
        .map((rec) => rec.companyId);

      const displayIds: CompanyId[] = trimmedQuery
        ? searchResults.map((c) => c.id)
        : emptyPunchedIds;

      return (
        <MacTerminal
          title='FIND // 严选名录检索'
          badge={`OPEN ${remainingPunches}/${totalPunchCapacity}`}
          ventsCount={20}
          className='crt-search-terminal'
        >
          {catalogCapWarning && (
            <View className='crt-io-warn-box' style={{ marginTop: '8px', marginBottom: '4px' }}>
              <View className='crt-io-warn-head'>
                <Text>! {catalogCapWarning}</Text>
              </View>
              {remainingPunches <= 0 && totalPunchCapacity < MAX_ACTIVE_SLOTS && (
                <View className='crt-io-actions'>
                  <View className='crt-cmd-btn is-primary' onClick={() => buyPunchPack()}>
                    <Text>¥{PACK_PRICE_CNY} 解锁 {PACK_PUNCH_SIZE} 个卡槽（演示） ▸</Text>
                  </View>
                </View>
              )}
            </View>
          )}

          {catalogNotice && (
            <View className='crt-io-log' style={{ marginTop: '6px' }}>
              <Text>OK &gt; {catalogNotice}</Text>
            </View>
          )}

          {/* 终端输入行 */}
            <View className='crt-search-prompt'>
              <Text className='crt-io-tag'>$ FIND &gt;</Text>
              <Input
                className='crt-io-input crt-search-input'
                placeholder='名称 / 代码 / 行业（如 茅台）'
                value={searchQuery}
                onInput={(e) => {
                  setSearchQuery(e.detail.value || '');
                  setPendingAddId(null);
                  setCatalogNotice('');
                }}
              />
              {trimmedQuery && (
                <View
                  className='crt-cmd-btn'
                  onClick={() => {
                    setSearchQuery('');
                    setPendingAddId(null);
                  }}
                >
                  <Text>CLR</Text>
                </View>
              )}
            </View>

            {/* 终端输出区（一行或多行结果） */}
            <View className='crt-search-output'>
              <View className='crt-search-status'>
                <Text>
                  {trimmedQuery
                    ? searching
                      ? `> QUERYING "${trimmedQuery}" ...`
                      : displayIds.length > 0
                        ? `> FOUND ${displayIds.length} MATCH(ES)`
                        : `! 0 MATCHES FOR "${trimmedQuery}"`
                    : emptyPunchedIds.length > 0
                      ? `> RETIRED SLOTS (${emptyPunchedIds.length}) · 买回免新孔`
                      : '> READY · 输入关键词检索（支持先填 0 股占永久席位）'}
                </Text>
              </View>

              {!trimmedQuery && displayIds.length === 0 ? (
                <View className='crt-search-empty-line'>
                  <Text>已持有公司请直接点展柜公仔调整股数或清仓</Text>
                </View>
              ) : trimmedQuery && !searching && displayIds.length === 0 ? (
                <View className='crt-search-empty-line'>
                  <Text>换个关键词试试，或去总部「许愿与反馈」留言</Text>
                </View>
              ) : (
                <View className='crt-search-rows'>
                  {displayIds.map((id) => {
                    const c = getComputedCompany(id);
                    const inCabinet = order.includes(id);
                    const alreadyPunched = punchHistory.some((p) => p.companyId === id);
                    const isExpanding = pendingAddId === id;
                    const parsedShares = Math.max(0, parseInt(addSharesText || '0', 10) || 0);

                    return (
                      <View className='crt-search-item' key={id}>
                        <View className='crt-search-row'>
                          <View className='crt-search-row-main'>
                            <View className='crt-search-row-top'>
                              <Text className='crt-search-code'>{c.code}</Text>
                              <Text className='crt-search-name'>{c.name}</Text>
                            </View>
                            <Text className='crt-search-sub'>
                              {inCabinet
                                ? `${c.sector} · 已在柜 ${(holdings[id] || 0).toLocaleString()} 股`
                                : alreadyPunched
                                  ? `${c.sector} · 永久席位（免耗孔）`
                                  : `${c.sector} · ${c.alias}`}
                            </Text>
                          </View>

                          {inCabinet ? (
                            <View className='crt-cmd-btn' onClick={() => openSheet(id)}>
                              <Text>[ 调股 ]</Text>
                            </View>
                          ) : (
                            <View
                              className={`crt-cmd-btn ${isExpanding ? 'is-active' : 'is-primary'} ${
                                punchBusy ? 'is-disabled' : ''
                              }`}
                              onClick={() => {
                                if (punchBusy) return;
                                setCatalogNotice('');
                                if (isExpanding) {
                                  setPendingAddId(null);
                                } else {
                                  setPendingAddId(id);
                                  setAddSharesText(alreadyPunched ? String(COMPANIES[id].stepShares) : '');
                                  setAddReason('');
                                }
                              }}
                            >
                              <Text>
                                {isExpanding ? '[ ESC ]' : alreadyPunched ? '+ 买回' : '+ 打孔'}
                              </Text>
                            </View>
                          )}
                        </View>

                        {isExpanding && !inCabinet && (
                          <View className='crt-io-console crt-search-subconsole'>
                            <View className='crt-io-input-line'>
                              <Text className='crt-io-tag'>SHARES&gt;</Text>
                              <Input
                                className='crt-io-input'
                                type='number'
                                placeholder={alreadyPunched ? '买回股数' : '0（仅占席位）'}
                                value={addSharesText}
                                onInput={(e) => setAddSharesText(e.detail.value || '')}
                              />
                              <Text className='crt-io-unit'>股</Text>
                            </View>

                            {!alreadyPunched && (
                              <View className='crt-io-input-line' style={{ marginTop: '6px' }}>
                                <Text className='crt-io-tag'>MEMO  &gt;</Text>
                                <Input
                                  className='crt-io-input'
                                  placeholder='买入理由时间胶囊（选填）'
                                  value={addReason}
                                  onInput={(e) => setAddReason(e.detail.value || '')}
                                />
                              </View>
                            )}

                            <View className='crt-search-subfoot'>
                              <Text className='crt-search-subhint'>
                                {alreadyPunched
                                  ? '免耗新孔，保存即入柜'
                                  : parsedShares > 0
                                    ? `第 ${String(punchHistory.length + 1).padStart(2, '0')} 孔 · 10 秒内可撤`
                                    : `第 ${String(punchHistory.length + 1).padStart(2, '0')} 孔 (0 股占席) · 10 秒内可撤`}
                              </Text>
                              <View
                                className={`crt-cmd-btn is-primary ${punchBusy ? 'is-disabled' : ''}`}
                                onClick={async () => {
                                  if (punchBusy) return;
                                  const ok = await addCompany(id, {
                                    shares: parsedShares,
                                    reason: alreadyPunched ? undefined : addReason,
                                  });
                                  if (ok) {
                                    setPendingAddId(null);
                                    setAddSharesText('');
                                    setAddReason('');
                                  }
                                }}
                              >
                                <Text>{alreadyPunched ? '↵ 确认买回' : '↵ 确认打孔'}</Text>
                              </View>
                            </View>
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          </MacTerminal>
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

            <MacSegmented
              value={fbCategory}
              options={FEEDBACK_CATEGORY_OPTIONS}
              block
              className='hq-feedback-seg'
              onChange={(cat) => {
                setFbCategory(cat);
                setFbError(null);
              }}
            />

            <View className='hq-feedback-box'>
              <View className='hq-feedback-slip-head'>
                <Text className='hq-feedback-slip-tag'>
                  {fbCategory === 'wishlist'
                    ? 'WISH_SLIP.TXT · 许愿签'
                    : fbCategory === 'suggestion'
                      ? 'IDEA_NOTE.TXT · 建议笺'
                      : 'ISSUE_LOG.TXT · 故障单'}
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

            <MacButton
              variant='default'
              block
              disabled={fbSubmitting}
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
                    ? '投递许愿签 ▸'
                    : fbCategory === 'suggestion'
                      ? '投递至总部信箱 ▸'
                      : '提交问题反馈 ▸'}
              </Text>
            </MacButton>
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
    const c = getComputedCompany(openSheetId);
    const maxBar = Math.max(c.revenue, c.netProfit, c.dividend, 1);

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

        {/* 经营汇总 + 终端持股 I/O（统一复用 1984 Snow White MacTerminal） */}
        {(() => {
          const punchInfo = getActivePunchInfo(c.id);
          const draftNum = Math.max(0, parseInt(draftShares || '0', 10) || 0);
          const previewCompany = editingShares && draftNum !== c.shares
            ? getComputedCompany(c.id, draftNum)
            : null;
          const divDelta = previewCompany ? previewCompany.dividend - c.dividend : 0;

          return (
            <MacTerminal
              title={`${c.name} · 经营账本`}
              badge={c.code}
              ventsCount={20}
              className='company-ledger-terminal'
              style={{ marginBottom: '14px' }}
            >
              {/* CRT 命令行持股输入/输出区 */}
              <View className='crt-io-section'>
                <View className='crt-io-prompt-row'>
                  <View className='crt-io-readout'>
                    <Text className='crt-io-gt'>&gt;</Text>
                    <Text className='crt-io-key'>SHARES</Text>
                    <Text className='crt-io-eq'>=</Text>
                    <Text className='crt-io-num'>{c.shares.toLocaleString()}</Text>
                    <Text className='crt-io-unit'>股</Text>
                    {!editingShares && <View className='mac-cursor crt-io-cursor' />}
                  </View>
                  <View
                    className={`crt-cmd-btn ${editingShares ? 'is-active' : ''}`}
                    onClick={() => {
                      setEditingShares((v) => !v);
                      setConfirmingClear(false);
                      setShareNotice('');
                      setDraftShares(String(c.shares));
                    }}
                  >
                    <Text>{editingShares ? '[ ESC ]' : '[ 调整持股 ]'}</Text>
                  </View>
                </View>

                {shareNotice && !editingShares && (
                  <View className='crt-io-log'>
                    <Text>OK &gt; {shareNotice}</Text>
                  </View>
                )}

                {editingShares && (
                  <View className='crt-io-console'>
                    <View className='crt-io-input-line'>
                      <Text className='crt-io-tag'>IN &gt;</Text>
                      <Input
                        className='crt-io-input'
                        type='number'
                        placeholder='输入持股数'
                        value={draftShares}
                        onInput={(e) => setDraftShares(e.detail.value || '')}
                      />
                      <Text className='crt-io-unit'>股</Text>
                    </View>

                    {previewCompany && (
                      <View className='crt-io-out-line'>
                        <Text className='crt-io-tag'>OUT&gt;</Text>
                        <Text className='crt-io-out-val'>
                          年分红 {fmtExact(previewCompany.dividend)}（
                          {divDelta >= 0 ? '+' : '-'}
                          {fmtExact(Math.abs(divDelta))}）
                        </Text>
                      </View>
                    )}

                    <View className='crt-io-actions'>
                      <View
                        className={`crt-cmd-btn is-primary ${punchBusy ? 'is-disabled' : ''}`}
                        onClick={async () => {
                          if (punchBusy) return;
                          if (draftNum === 0) {
                            setConfirmingClear(true);
                            return;
                          }
                          const ok = await saveShares(c.id, draftNum);
                          if (ok) {
                            setEditingShares(false);
                            setConfirmingClear(false);
                            setShareNotice(`SHARES -> ${draftNum.toLocaleString()} 股`);
                          }
                        }}
                      >
                        <Text>{punchBusy ? 'SAVING...' : '↵ 保存股数'}</Text>
                      </View>
                      <View
                        className={`crt-cmd-btn is-danger ${punchBusy ? 'is-disabled' : ''}`}
                        onClick={() => {
                          if (!punchBusy) setConfirmingClear((v) => !v);
                        }}
                      >
                        <Text>{confirmingClear ? '取消清仓' : '清仓 (0)'}</Text>
                      </View>
                    </View>

                    {confirmingClear && (
                      <View className='crt-io-warn-box'>
                        <View className='crt-io-warn-head'>
                          <Text>
                            ! WARN: CLEAR POSITION -&gt; 0（
                            {punchInfo
                              ? `第 ${String(punchInfo.holeNumber).padStart(2, '0')} 孔永久保留`
                              : c.code}
                            ）
                          </Text>
                        </View>
                        {punchInfo?.record.reason && (
                          <View className='crt-io-warn-capsule'>
                            <Text>MEMO: “{punchInfo.record.reason}”</Text>
                          </View>
                        )}
                        <View className='crt-io-warn-desc'>
                          <Text>移出展柜，以后买回不再消耗新孔。确认执行？</Text>
                        </View>
                        <View className='crt-io-actions'>
                          <View
                            className='crt-cmd-btn'
                            onClick={() => setConfirmingClear(false)}
                          >
                            <Text>[ N ] 再拿一拿</Text>
                          </View>
                          <View
                            className={`crt-cmd-btn is-danger-fill ${punchBusy ? 'is-disabled' : ''}`}
                            onClick={async () => {
                              if (punchBusy) return;
                              const ok = await removeCompany(c.id);
                              if (ok) {
                                setConfirmingClear(false);
                                setEditingShares(false);
                                closeSheet();
                              }
                            }}
                          >
                            <Text>[ Y ] 确认清仓</Text>
                          </View>
                        </View>
                      </View>
                    )}
                  </View>
                )}
              </View>

              <View className='company-crt-kpis'>
                <View className='company-crt-kpi'>
                  <Text className='company-crt-kpi-k'>每赚 1 亿归你</Text>
                  <Text className='company-crt-kpi-v'>¥{c.per100M.toFixed(1)}</Text>
                </View>
                <View className='company-crt-kpi'>
                  <Text className='company-crt-kpi-k'>为你全力开工</Text>
                  <Text className='company-crt-kpi-v'>{c.exclusiveSeconds.toFixed(1)} 秒/年</Text>
                </View>
                <View className='company-crt-kpi'>
                  <Text className='company-crt-kpi-k'>今年上缴现金</Text>
                  <Text className='company-crt-kpi-v is-navy'>{fmtExact(c.dividend)}</Text>
                </View>
              </View>

              <View className='company-crt-funnel'>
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
                    <Text className='bold is-navy'>{fmtExact(c.dividend)}</Text>
                  </View>
                  <View className='funnel-track'>
                    <View className='funnel-fill fill-div' style={{ width: `${(c.dividend / maxBar) * 100}%` }} />
                  </View>
                </View>
                <View className={`company-crt-note ${c.dividendWarning ? 'warn' : ''}`}>
                  {c.dividendWarning ? '! ' : '✓ '}
                  {c.dividendNote}
                </View>
              </View>
            </MacTerminal>
          );
        })()}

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
