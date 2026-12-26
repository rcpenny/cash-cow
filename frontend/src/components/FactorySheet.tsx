import React, { useEffect, useState } from 'react';
import { View, Text, Input, Textarea } from '@tarojs/components';
import { apiRequest, ApiError } from '@/platform/request';
import { COMPANIES, getSceneMeta } from '@/domain/catalog';
import { fmtExact } from '@/domain/calculator';
import type {
  BackendCompany,
  BackendFeedbackListResponse,
  BackendUserFeedback,
  CompaniesCatalogResponse,
  CompanyId,
  ComputedCompany,
} from '@/domain/types';
import {
  MAX_ACTIVE_SLOTS,
  PACK_PRICE_CNY,
  PACK_PUNCH_SIZE,
  useGroupStore,
} from '@/store/GroupContext';
import { renderScenicDioramaSVG } from '@/art/scenicDioramas';
import { ToyFigure } from './ToyFigure';
import { MacButton, MacSegmented, MacTerminal } from './MacPrimitives';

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
    c.physical.type === 'dairy' ||
    c.physical.type === 'generic'
  ) {
    const iconMap = { hydro: '⚡', energy: '🚂', 'tech-cloud': '☁️', dairy: '🥛', generic: '🏭' };
    const labelMap = {
      hydro: '年度归属绿电产出',
      energy: '年度归属能源产出',
      'tech-cloud': '年度归属活跃连接',
      dairy: '年度归属纯奶产出',
      generic: '年度归属实业产出',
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
    feedbackSent,
    buyPunchPack,
    addCompany,
    removeCompany,
    getActivePunchInfo,
    saveShares,
    openSheet,
    sendFeedback,
    punchBusy,
  } = useGroupStore();

  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [fbCategory, setFbCategory] = useState<'wishlist' | 'suggestion' | 'bug'>('wishlist');
  const [fbContent, setFbContent] = useState('');
  const [fbSubmitting, setFbSubmitting] = useState(false);
  const [fbMsg, setFbMsg] = useState<string | null>(null);
  const [fbError, setFbError] = useState<string | null>(null);
  const [fbTab, setFbTab] = useState<'write' | 'inbox'>('write');
  const [myFeedbacks, setMyFeedbacks] = useState<BackendUserFeedback[]>([]);
  const [fbLoading, setFbLoading] = useState<boolean>(false);
  const [fbUnread, setFbUnread] = useState<number>(0);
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
    if (openSheetId && !openSheetId.startsWith('__')) {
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
    if (openSheetId !== '__about_feedback__') return;
    let cancelled = false;
    setFbLoading(true);
    apiRequest<BackendFeedbackListResponse>({
      path: '/api/v1/feedbacks',
      method: 'GET',
    })
      .then((res) => {
        if (cancelled) return;
        const items = Array.isArray(res?.feedbacks) ? res.feedbacks : [];
        const unread = Number(res?.unreadReplyCount) || 0;
        setMyFeedbacks(items);
        setFbUnread(unread);
        if (unread > 0) {
          setFbTab('inbox');
          apiRequest({ path: '/api/v1/feedbacks/read', method: 'POST' })
            .then(() => {
              if (!cancelled) setFbUnread(0);
            })
            .catch(() => {});
        } else {
          setFbTab('write');
        }
      })
      .catch(() => {
        if (!cancelled) setMyFeedbacks([]);
      })
      .finally(() => {
        if (!cancelled) setFbLoading(false);
      });
    return () => {
      cancelled = true;
    };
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
          const items = Array.isArray(res?.companies) ? res.companies : [];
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

  if (!openSheetId) return null;

  const renderBody = () => {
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
                                  setAddSharesText(alreadyPunched ? String(COMPANIES[id]?.stepShares ?? 100) : '');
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

    // 2D. 给 CASH COW 反馈（写许愿签 / 我的回信）
    if (openSheetId === '__about_feedback__') {
      const catLabelMap: Record<BackendUserFeedback['category'], string> = {
        wishlist: '许愿公司',
        suggestion: '功能建议',
        bug: '问题反馈',
      };
      const statusLabelMap: Record<BackendUserFeedback['status'], string> = {
        pending: '待查收',
        accepted: '已采纳',
        resolved: '已处理',
        closed: '已关闭',
      };
      const fbTabOptions: ReadonlyArray<{ value: 'write' | 'inbox'; label: string }> = [
        { value: 'write', label: '写许愿签' },
        {
          value: 'inbox',
          label:
            myFeedbacks.length > 0
              ? `我的回信 (${myFeedbacks.length})`
              : '我的回信',
        },
      ];

      return (
        <>
          <View className='sheet-header'>
            <View>
              <View className='replay-kicker'>WISHLIST & FEEDBACK</View>
              <View className='sheet-title' style={{ marginTop: '6px' }}>
                许愿与回信
              </View>
            </View>
            <View className='sheet-close-btn' onClick={closeSheet}>
              ✕
            </View>
          </View>

          <View className='hq-sheet-body'>
            <MacSegmented
              value={fbTab}
              options={fbTabOptions}
              block
              className='hq-feedback-seg'
              onChange={(nextTab) => {
                setFbTab(nextTab);
                if (nextTab === 'inbox' && fbUnread > 0) {
                  apiRequest({ path: '/api/v1/feedbacks/read', method: 'POST' })
                    .then(() => setFbUnread(0))
                    .catch(() => {});
                }
              }}
            />

            {fbTab === 'write' ? (
              <>
                <View className='hq-fund-desc' style={{ marginBottom: '12px' }}>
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
                      const refreshed = await apiRequest<BackendFeedbackListResponse>({
                        path: '/api/v1/feedbacks',
                        method: 'GET',
                      }).catch(() => null);
                      if (refreshed && Array.isArray(refreshed.feedbacks)) {
                        setMyFeedbacks(refreshed.feedbacks);
                      }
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
              </>
            ) : (
              <MacTerminal
                title='MAILBOX // 我的许愿与回信'
                badge={`${String(myFeedbacks.length).padStart(2, '0')} ITEMS`}
                ventsCount={20}
                className='crt-fb-terminal'
              >
                {fbLoading ? (
                  <View className='crt-fb-empty'>
                    <Text>&gt; LOADING MAILBOX...</Text>
                  </View>
                ) : myFeedbacks.length === 0 ? (
                  <View className='crt-fb-empty'>
                    <Text>&gt; 还没有投递过许愿签，去左边写一条吧</Text>
                  </View>
                ) : (
                  <View className='crt-fb-list'>
                    {myFeedbacks.map((fb) => (
                      <View className='crt-fb-item' key={fb.id}>
                        <View className='crt-fb-head'>
                          <Text className='crt-fb-date'>
                            {fb.feedbackDate} · {catLabelMap[fb.category] || fb.category}
                          </Text>
                          <Text
                            className={`crt-fb-status ${fb.replyContent ? 'is-replied' : ''}`}
                          >
                            {fb.replyContent
                              ? statusLabelMap[fb.status] || '已回信'
                              : '待查收'}
                          </Text>
                        </View>
                        <View className='crt-fb-user-msg'>
                          <Text>{fb.content}</Text>
                        </View>
                        {fb.replyContent ? (
                          <View className='crt-fb-reply-box'>
                            <Text className='crt-fb-reply-kicker'>
                              &gt; 开发者回信
                              {fb.repliedAt ? ` · ${fb.repliedAt.slice(0, 10)}` : ''}
                            </Text>
                            <Text className='crt-fb-reply-txt'>{fb.replyContent}</Text>
                          </View>
                        ) : (
                          <Text className='crt-fb-waiting'>
                            &gt; 已投入总部信箱，等待开发者回信...
                          </Text>
                        )}
                      </View>
                    ))}
                  </View>
                )}
              </MacTerminal>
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
              <View className='scenic-location-badge'>📍 {getSceneMeta(c.id, c.name, c.sector).location}</View>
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
                            ! WARN: CLEAR -&gt; 0（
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
