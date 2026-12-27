import React, { useEffect, useState } from 'react';
import { View, Text, Input, Textarea } from '@tarojs/components';
import { apiRequest, ApiError } from '@/platform/request';
import { COMPANIES } from '@/domain/catalog';
import { fmtExact, formatOwnerOutputLine } from '@/domain/calculator';
import type {
  BackendCompany,
  BackendFeedbackListResponse,
  BackendUserFeedback,
  CompaniesCatalogResponse,
  CompanyId,
} from '@/domain/types';
import {
  MAX_ACTIVE_SLOTS,
  MAX_HOLDING_SHARES,
  PACK_PRICE_CNY,
  PACK_PUNCH_SIZE,
  useGroupStore,
} from '@/store/GroupContext';
import { PixelCowIcon, resolvePixelCowSector } from './PixelCowIcon';
import { MacButton, MacSegmented, MacTerminal } from './MacPrimitives';

const FEEDBACK_CATEGORY_OPTIONS = [
  { value: 'wishlist', label: '许愿公司' },
  { value: 'suggestion', label: '功能建议' },
  { value: 'bug', label: '问题反馈' },
] as const;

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
    lastActionError,
    clearLastActionError,
    catalogPresetCompanyId,
    markFeedbacksRead,
    setUnreadReplyCount,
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
  const [shareError, setShareError] = useState<string>('');

  useEffect(() => {
    setEditingShares(false);
    setConfirmingClear(false);
    setShareNotice('');
    setShareError('');
    clearLastActionError();
    if (openSheetId && !openSheetId.startsWith('__')) {
      setDraftShares(String(holdings[openSheetId as CompanyId] || 0));
    }
    if (openSheetId !== '__about_feedback__') {
      setFbMsg(null);
      setFbError(null);
    }
    if (openSheetId !== '__company_catalog__') {
      setPendingAddId(null);
      setAddSharesText('');
      setAddReason('');
      setSearchQuery('');
      setSearchResults([]);
      setCatalogNotice('');
    } else if (catalogPresetCompanyId) {
      setPendingAddId(catalogPresetCompanyId);
      setAddSharesText(String(COMPANIES[catalogPresetCompanyId]?.stepShares ?? 100));
      setAddReason('');
      setSearchQuery('');
      setSearchResults([]);
      setCatalogNotice('');
    }
  }, [openSheetId, catalogPresetCompanyId]);

  useEffect(() => {
    if (openSheetId !== '__about_feedback__') return;
    let cancelled = false;
    setFbLoading(true);
    void (async () => {
      try {
        const res = await apiRequest<BackendFeedbackListResponse>({
          path: '/api/v1/feedbacks',
          method: 'GET',
        });
        if (cancelled) return;
        const items = Array.isArray(res?.feedbacks) ? res.feedbacks : [];
        const unread = Number(res?.unreadReplyCount) || 0;
        setMyFeedbacks(items);
        setFbUnread(unread);
        setUnreadReplyCount(unread);
        if (unread > 0) {
          setFbTab('inbox');
          await markFeedbacksRead();
          if (!cancelled) {
            setFbUnread(0);
          }
        } else {
          setFbTab('write');
        }
      } catch {
        if (!cancelled) setMyFeedbacks([]);
      } finally {
        if (!cancelled) setFbLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [openSheetId, markFeedbacksRead, setUnreadReplyCount]);

  const filterLocalCompanies = (rawQuery: string): CompanyId[] => {
    const q = rawQuery.trim().toLowerCase();
    if (!q) return [];

    if (catalogCompanies.length > 0) {
      return catalogCompanies
        .filter((c) => {
          const hay = [
            c.id,
            c.code,
            c.name,
            c.alias,
            c.sectorName,
            c.subSectorName,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          return hay.includes(q);
        })
        .slice(0, 20)
        .map((c) => c.id);
    }

    return Object.values(COMPANIES)
      .filter((c) => {
        const hay = [c.id, c.code, c.name, c.alias, c.sector]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 20)
      .map((c) => c.id);
  };

  useEffect(() => {
    if (openSheetId !== '__company_catalog__') return;
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    // 1. 先立即用内存名录（或内置名录）本地过滤，保证输入 600519 / 519 / 茅台 0 延迟命中且离线可用
    const localIds = filterLocalCompanies(q);
    const localItems = localIds.map((id) => {
      const fromCatalog = catalogCompanies.find((c) => c.id === id);
      if (fromCatalog) return fromCatalog;
      const c = COMPANIES[id];
      return {
        id: c.id,
        code: c.code,
        name: c.name,
        alias: c.alias,
        sector: 0,
        sectorName: c.sector,
        subSector: 0,
        subSectorName: c.sector,
      } as BackendCompany;
    });
    setSearchResults(localItems);

    // 2. 同时请求后端检索同步最新全量名录；若后端未启动或超时，保留本地匹配结果不清空
    let cancelled = false;
    setSearching(localItems.length === 0);
    const timer = setTimeout(() => {
      apiRequest<CompaniesCatalogResponse>({
        path: `/api/v1/companies?q=${encodeURIComponent(q)}&limit=20`,
        method: 'GET',
      })
        .then((res) => {
          if (cancelled) return;
          if (Array.isArray(res?.companies)) {
            setSearchResults(res.companies);
          }
        })
        .catch(() => {
          // 保留本地过滤结果，避免离线或后端未启动时被清空
        })
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [openSheetId, searchQuery, catalogCompanies]);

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
                                ? `${c.sector} · 已在柜 ${holdings[id] || 0} 股`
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
                                    ? `第 ${String(punchHistory.length + 1).padStart(2, '0')} 孔 · 5 秒内可撤`
                                    : `第 ${String(punchHistory.length + 1).padStart(2, '0')} 孔 (0 股占席) · 5 秒内可撤`}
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

    // 2B. 关于 OAKTREE CLUB · 运营思路
    if (openSheetId === '__about_fund__') {
      return (
        <>
          <View className='sheet-header'>
            <View>
              <View className='replay-kicker'>OPERATING STRATEGY</View>
              <View className='sheet-title' style={{ marginTop: '6px' }}>
                橡树俱乐部 · 初心与思路
              </View>
            </View>
            <View className='sheet-close-btn' onClick={closeSheet}>
              ✕
            </View>
          </View>

          <View className='hq-sheet-body'>
            <View className='hq-section-title' style={{ marginBottom: '10px' }}>
              <Text className='hq-h3'>种下好公司的橡果，交给时间长成参天橡树</Text>
            </View>
            <View className='hq-fund-desc'>
              做橡树俱乐部（OAKTREE CLUB）的初衷很简单：买股票就是买公司。把吵闹的“市场先生”关在门外，只看名下实业的真实产出与落袋现金，好公司才拿得住、睡得香。
            </View>
            <View className='hq-fund-desc' style={{ marginBottom: 0 }}>
              我们不塞广告，也不按月收“房租”。App 的收入会持续买入优质现金牛公司，把收入变成源源不断的分红——交服务器和 AI Token 成本，顺便给开发者发点“分红咖啡钱”，让橡树俱乐部陪你一起慢慢变老。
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
              onChange={async (nextTab) => {
                setFbTab(nextTab);
                if (nextTab === 'inbox' && fbUnread > 0) {
                  await markFeedbacksRead();
                  setFbUnread(0);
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

    // 3. 公司巡视实景 Sheet（路线 A：像素小奶牛键帽徽标 + 统一 MacTerminal 实业读数与命令行调股）
    const c = getComputedCompany(openSheetId);
    const maxBar = Math.max(c.revenue, c.netProfit, c.dividend, 1);
    const punchInfo = getActivePunchInfo(c.id);
    const sectorKey = resolvePixelCowSector(c.sector, c.physical.type);
    const slotLabel = punchInfo
      ? `SLOT ${String(punchInfo.holeNumber).padStart(2, '0')}`
      : 'EQUITY';
    const physicalLine = formatOwnerOutputLine(c);

    return (
      <>
        <View className='sheet-header'>
          <View className='sheet-cow-head'>
            <View className='sheet-cow-badge'>
              <PixelCowIcon companyId={c.id} sector={sectorKey} size={34} />
            </View>
            <View>
              <View className='sheet-title'>{c.name}</View>
              <View className='sheet-sub'>
                {slotLabel} · {c.code} · {c.sector}
              </View>
            </View>
          </View>
          <View className='sheet-close-btn' onClick={closeSheet}>
            ✕
          </View>
        </View>

        {/* 经营汇总 + 终端持股 I/O + 实业产出读数（统一复用 1984 Snow White MacTerminal） */}
        {(() => {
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
                    <Text className='crt-io-num'>{c.shares}</Text>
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
                        onInput={(e) => {
                          setDraftShares(e.detail.value || '');
                          setShareError('');
                          clearLastActionError();
                        }}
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

                    {(shareError || lastActionError) && (
                      <View className='crt-io-warn-box' style={{ marginTop: '6px' }}>
                        <View className='crt-io-warn-head'>
                          <Text>! {shareError || lastActionError}</Text>
                        </View>
                      </View>
                    )}

                    <View className='crt-io-actions'>
                      <View
                        className={`crt-cmd-btn is-primary ${punchBusy ? 'is-disabled' : ''}`}
                        onClick={async () => {
                          if (punchBusy) return;
                          setShareError('');
                          clearLastActionError();
                          if (draftNum === 0) {
                            setConfirmingClear(true);
                            return;
                          }
                          const effectiveMax = c.totalShares > 0
                            ? Math.min(c.totalShares, MAX_HOLDING_SHARES)
                            : MAX_HOLDING_SHARES;
                          if (draftNum > MAX_HOLDING_SHARES) {
                            setShareError('单家公司持股数不能超过 1000 万股');
                            return;
                          }
                          if (draftNum > effectiveMax) {
                            setShareError('持股数不能超过该公司总股本');
                            return;
                          }
                          const ok = await saveShares(c.id, draftNum);
                          if (ok) {
                            setEditingShares(false);
                            setConfirmingClear(false);
                            setShareNotice(`SHARES -> ${draftNum} 股`);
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
                  <Text className='company-crt-kpi-k'>年度现金分红</Text>
                  <Text className='company-crt-kpi-v is-navy'>{fmtExact(c.dividend)}</Text>
                </View>
              </View>

              <View className='company-crt-funnel'>
                <View className='funnel-row'>
                  <View className='funnel-meta'>
                    <Text>归属营业收入</Text>
                    <Text className='bold'>{fmtExact(c.revenue)}</Text>
                  </View>
                  <View className='funnel-track'>
                    <View className='funnel-fill fill-rev' style={{ width: `${(c.revenue / maxBar) * 100}%` }} />
                  </View>
                </View>
                <View className='funnel-row'>
                  <View className='funnel-meta'>
                    <Text>归属净利润</Text>
                    <Text className='bold'>{fmtExact(c.netProfit)}</Text>
                  </View>
                  <View className='funnel-track'>
                    <View className='funnel-fill fill-prof' style={{ width: `${(c.netProfit / maxBar) * 100}%` }} />
                  </View>
                </View>
                <View className='funnel-row'>
                  <View className='funnel-meta'>
                    <Text>归属现金分红</Text>
                    <Text className='bold is-navy'>{fmtExact(c.dividend)}</Text>
                  </View>
                  <View className='funnel-track'>
                    <View className='funnel-fill fill-div' style={{ width: `${(c.dividend / maxBar) * 100}%` }} />
                  </View>
                </View>
                <View className='company-crt-physical'>
                  <Text className='company-crt-physical-txt'>{physicalLine}</Text>
                </View>

                <View className={`company-crt-note ${c.dividendWarning ? 'warn' : ''}`}>
                  {c.dividendWarning ? '! ' : '✓ '}
                  {c.dividendNote}
                </View>
              </View>
            </MacTerminal>
          );
        })()}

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
