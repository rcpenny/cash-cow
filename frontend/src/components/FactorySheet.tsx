import React, { useEffect, useState } from 'react';
import { View, Text, Input, Textarea, ScrollView } from '@tarojs/components';
import { apiRequest, ApiError } from '@/platform/request';
import { COMPANIES } from '@/domain/catalog';
import { fmtExact, formatOwnerOutputLine } from '@/domain/calculator';
import {
  getCapitalAllocationSummary,
  getFiveYearReturn,
} from '@/domain/shareholderReturn';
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
  useGroupStore,
} from '@/store/GroupContext';
import { PixelCowIcon, resolvePixelCowSector } from './PixelCowIcon';
import { PunchCardBanner } from './PunchCardBanner';

const FEEDBACK_CATEGORY_OPTIONS = [
  { value: 'wishlist', label: '许愿公司' },
  { value: 'suggestion', label: '功能建议' },
  { value: 'bug', label: '问题反馈' },
] as const;

function computePunchDays(dateStr?: string): number | null {
  if (!dateStr) return null;
  const normalized = dateStr.replace(/\./g, '-').slice(0, 10);
  const start = new Date(`${normalized}T00:00:00`).getTime();
  if (Number.isNaN(start)) return null;
  return Math.max(1, Math.floor((Date.now() - start) / 86400000) + 1);
}

export const FactorySheet: React.FC = () => {
  const {
    openSheetId,
    closeSheet,
    order,
    holdings,
    catalogCompanies,
    getComputedCompany,
    punchHistory,
    remainingPunches,
    catalogCapWarning,
    lastActionError,
    clearLastActionError,
    catalogPresetCompanyId,
    catalogPresetShares,
    markFeedbacksRead,
    setUnreadReplyCount,
    addCompany,
    removeCompany,
    getActivePunchInfo,
    saveShares,
    openSheet,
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
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<BackendCompany[]>([]);
  const [searching, setSearching] = useState<boolean>(false);

  const [editingShares, setEditingShares] = useState<boolean>(false);
  const [draftShares, setDraftShares] = useState<string>('');
  const [confirmingClear, setConfirmingClear] = useState<boolean>(false);
  const [shareNotice, setShareNotice] = useState<string>('');
  const [shareError, setShareError] = useState<string>('');
  const [selectedReturnIdx, setSelectedReturnIdx] = useState<number>(4);

  useEffect(() => {
    setEditingShares(false);
    setConfirmingClear(false);
    setShareNotice('');
    setShareError('');
    setSelectedReturnIdx(4);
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
    } else if (catalogPresetCompanyId) {
      setPendingAddId(catalogPresetCompanyId);
      setAddSharesText(
        String(
          catalogPresetShares !== null
            ? catalogPresetShares
            : COMPANIES[catalogPresetCompanyId]?.stepShares ?? 100
        )
      );
      setAddReason('');
      setSearchQuery('');
      setSearchResults([]);
    }
  }, [openSheetId, catalogPresetCompanyId, catalogPresetShares]);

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
          // keep local results when offline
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
    // 0. 20 孔打孔卡完整弹层
    if (openSheetId === '__punch_card__') {
      return <PunchCardBanner />;
    }

    // 1. 严选名录检索与打孔
    if (openSheetId === '__company_catalog__') {
      const trimmedQuery = searchQuery.trim();
      const emptyPunchedIds: CompanyId[] = punchHistory
        .filter((rec) => !order.includes(rec.companyId))
        .map((rec) => rec.companyId);

      const defaultIds: CompanyId[] =
        catalogPresetCompanyId && !emptyPunchedIds.includes(catalogPresetCompanyId)
          ? [catalogPresetCompanyId, ...emptyPunchedIds]
          : emptyPunchedIds;

      const displayIds: CompanyId[] = trimmedQuery
        ? searchResults.map((c) => c.id)
        : defaultIds;

      return (
        <View className='catalog-sheet'>
          <View className='sheet-header'>
            <View>
              <Text className='sheet-kicker'>
                严选名录 · 余 {remainingPunches}/{MAX_ACTIVE_SLOTS} 孔
              </Text>
              <Text className='sheet-title'>
                {remainingPunches === 0 ? '买回空仓实业' : '打孔收录新实业'}
              </Text>
            </View>
            <View className='sheet-close-btn' onClick={closeSheet}>
              <Text>✕</Text>
            </View>
          </View>

          {catalogCapWarning && (
            <View className='bento-alert is-danger'>
              <Text>{catalogCapWarning}</Text>
            </View>
          )}

          <View className='bento-search-box'>
            <Input
              className='bento-search-input'
              placeholder='搜索公司名称、代码（如 600519）或行业'
              value={searchQuery}
              onInput={(e) => {
                setSearchQuery(e.detail.value || '');
                setPendingAddId(null);
              }}
            />
            {trimmedQuery && (
              <View
                className='bento-search-clear'
                onClick={() => {
                  setSearchQuery('');
                  setPendingAddId(null);
                }}
              >
                <Text>清空</Text>
              </View>
            )}
          </View>

          <Text className='bento-search-status'>
            {trimmedQuery
              ? searching
                ? `正在检索「${trimmedQuery}」...`
                : displayIds.length > 0
                  ? `找到 ${displayIds.length} 家严选公司`
                  : `未找到与「${trimmedQuery}」匹配的公司`
              : emptyPunchedIds.length > 0
                ? `空仓留席（${emptyPunchedIds.length} 家，买回免耗新孔）`
                : '输入名称或代码检索严选名录，支持先填 0 股占永久席位'}
          </Text>

          {!trimmedQuery && displayIds.length === 0 ? (
            <View className='bento-empty-hint'>
              <Text>已持有的公司请在总账页直接点击卡片调整持股或清仓。</Text>
            </View>
          ) : trimmedQuery && !searching && displayIds.length === 0 ? (
            <View className='bento-empty-hint'>
              <Text>换个关键词试试，或前往页脚「许愿与反馈」告诉我们你想收录的公司。</Text>
            </View>
          ) : (
            <View className='bento-search-list'>
              {displayIds.map((id) => {
                const c = getComputedCompany(id);
                const sectorKey = resolvePixelCowSector(c.sector, c.physical.type);
                const inCabinet = order.includes(id);
                const alreadyPunched = punchHistory.some((p) => p.companyId === id);
                const isExpanding = pendingAddId === id;
                const parsedShares = Math.max(0, parseInt(addSharesText || '0', 10) || 0);

                return (
                  <View className='bento-search-card' key={id}>
                    <View className='bento-search-row'>
                      <View className='bento-search-left'>
                        <View className='co-icon-box is-sm'>
                          <PixelCowIcon companyId={id} sector={sectorKey} size={26} />
                        </View>
                        <View className='bento-search-info'>
                          <View className='bento-search-top'>
                            <Text className='bento-search-name'>{c.name}</Text>
                            <Text className='bento-search-code'>{c.code}</Text>
                          </View>
                          <Text className='bento-search-sub'>
                            {inCabinet
                              ? `${c.sector} · 已持 ${holdings[id] || 0} 股`
                              : alreadyPunched
                                ? `${c.sector} · 永久席位（免耗孔）`
                                : `${c.sector} · ${c.alias}`}
                          </Text>
                        </View>
                      </View>

                      {inCabinet ? (
                        <View className='bento-chip-btn' onClick={() => openSheet(id)}>
                          <Text>调股</Text>
                        </View>
                      ) : (
                        <View
                          className={`bento-chip-btn ${isExpanding ? 'is-muted' : 'is-dark'} ${
                            punchBusy ? 'is-disabled' : ''
                          }`}
                          onClick={() => {
                            if (punchBusy) return;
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
                            {isExpanding ? '收起' : alreadyPunched ? '+ 买回' : '+ 打孔'}
                          </Text>
                        </View>
                      )}
                    </View>

                    {isExpanding && !inCabinet && (
                      <View className='bento-subform'>
                        <View className='bento-field-row'>
                          <Text className='bento-field-label'>持股数量</Text>
                          <View className='bento-field-input-wrap'>
                            <Input
                              className='bento-field-input'
                              type='number'
                              placeholder={alreadyPunched ? '输入买回股数' : '0（仅占席位）'}
                              value={addSharesText}
                              onInput={(e) => setAddSharesText(e.detail.value || '')}
                            />
                            <Text className='bento-field-unit'>股</Text>
                          </View>
                        </View>

                        {!alreadyPunched && (
                          <View className='bento-field-row'>
                            <Text className='bento-field-label'>买入理由</Text>
                            <Input
                              className='bento-field-input is-wide'
                              placeholder='留给未来自己的一句话（选填）'
                              value={addReason}
                              onInput={(e) => setAddReason(e.detail.value || '')}
                            />
                          </View>
                        )}

                        <View className='bento-subform-foot'>
                          <Text className='bento-subform-hint'>
                            {alreadyPunched
                              ? '免耗新孔，确认即入柜'
                              : parsedShares > 0
                                ? `将落印第 ${String(punchHistory.length + 1).padStart(2, '0')} 孔`
                                : `第 ${String(punchHistory.length + 1).padStart(2, '0')} 孔 · 0 股先占席位`}
                          </Text>
                          <View
                            className={`bento-btn is-dark is-sm ${punchBusy ? 'is-disabled' : ''}`}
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
                            <Text>{alreadyPunched ? '确认买回' : '确认落孔'}</Text>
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
      );
    }

    // 2A. 初心与思路
    if (openSheetId === '__about_fund__') {
      return (
        <View>
          <View className='sheet-header'>
            <View>
              <Text className='sheet-kicker'>关于橡树俱乐部</Text>
              <Text className='sheet-title'>初心与思路</Text>
            </View>
            <View className='sheet-close-btn' onClick={closeSheet}>
              <Text>✕</Text>
            </View>
          </View>

          <View className='about-body'>
            <Text className='about-lead'>种下好公司的橡果，交给时间长成参天橡树</Text>
            <Text className='about-para'>
              做橡树俱乐部（OAKTREE CLUB）的初衷很简单：买股票就是买公司。把吵闹的“市场先生”关在门外，只看名下实业的真实产出与落袋现金，好公司才拿得住、睡得香。
            </Text>
            <Text className='about-para'>
              我们不塞广告，也不按月收“房租”。App 的收入会持续买入优质现金牛公司，把收入变成源源不断的分红——交服务器和 AI Token 成本，顺便给开发者发点“分红咖啡钱”，让橡树俱乐部陪你一起慢慢变老。
            </Text>
          </View>
        </View>
      );
    }

    // 2B. 口径与底线
    if (openSheetId === '__about_compliance__') {
      return (
        <View>
          <View className='sheet-header'>
            <View>
              <Text className='sheet-kicker'>计算口径与底线</Text>
              <Text className='sheet-title'>计算口径与不为清单</Text>
            </View>
            <View className='sheet-close-btn' onClick={closeSheet}>
              <Text>✕</Text>
            </View>
          </View>

          <View className='about-body'>
            <Text className='about-para'>
              所有数据取自上市公司公开财报，按「你的持股 ÷ 总股本」等比穿透，外币按最新汇率折成人民币。只做轻松好懂的企业主账本，保留两位小数。
            </Text>
            <View className='about-card'>
              <View className='about-check-item'>
                <Text className='about-check-dot'>✓</Text>
                <Text className='about-check-text'>
                  <Text className='bold'>不荐股，不猜涨跌</Text>：不预测股价，不给买卖建议，买哪家全凭老板自己眼光。
                </Text>
              </View>
              <View className='about-check-item'>
                <Text className='about-check-dot'>✓</Text>
                <Text className='about-check-text'>
                  <Text className='bold'>不碰钱，不连券商</Text>：只记你手动填的股数，碰不到你的资金和交易账户。
                </Text>
              </View>
              <View className='about-check-item'>
                <Text className='about-check-dot'>✓</Text>
                <Text className='about-check-text'>
                  <Text className='bold'>只用公开财报</Text>：所有经营与分红数据均来自公开披露，与所涉公司无任何官方关联。
                </Text>
              </View>
            </View>
          </View>
        </View>
      );
    }

    // 2C. 许愿与回信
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

      return (
        <View>
          <View className='sheet-header'>
            <View>
              <Text className='sheet-kicker'>总部信箱</Text>
              <Text className='sheet-title'>许愿与回信</Text>
            </View>
            <View className='sheet-close-btn' onClick={closeSheet}>
              <Text>✕</Text>
            </View>
          </View>

          <View className='bento-seg'>
            <View
              className={`bento-seg-btn ${fbTab === 'write' ? 'active' : ''}`}
              onClick={() => setFbTab('write')}
            >
              <Text>写许愿签</Text>
            </View>
            <View
              className={`bento-seg-btn ${fbTab === 'inbox' ? 'active' : ''}`}
              onClick={async () => {
                setFbTab('inbox');
                if (fbUnread > 0) {
                  await markFeedbacksRead();
                  setFbUnread(0);
                }
              }}
            >
              <Text>
                {myFeedbacks.length > 0 ? `我的回信 (${myFeedbacks.length})` : '我的回信'}
              </Text>
            </View>
          </View>

          {fbTab === 'write' ? (
            <View className='fb-write-wrap'>
              <Text className='about-para'>
                想收录哪家现金牛，或者有什么好点子？尽管写下来，每人每天可提交 1 条。
              </Text>

              <View className='bento-seg is-compact'>
                {FEEDBACK_CATEGORY_OPTIONS.map((opt) => (
                  <View
                    key={opt.value}
                    className={`bento-seg-btn ${fbCategory === opt.value ? 'active' : ''}`}
                    onClick={() => {
                      setFbCategory(opt.value);
                      setFbError(null);
                    }}
                  >
                    <Text>{opt.label}</Text>
                  </View>
                ))}
              </View>

              <View className='fb-box'>
                <View className='fb-box-head'>
                  <Text className='mono-xs'>
                    {fbCategory === 'wishlist'
                      ? '许愿公司'
                      : fbCategory === 'suggestion'
                        ? '功能建议'
                        : '问题反馈'}
                  </Text>
                  <Text className='mono-xs'>{fbContent.length} / 500</Text>
                </View>
                <Textarea
                  className='fb-textarea'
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
                className={`bento-btn is-dark is-block ${fbSubmitting ? 'is-disabled' : ''}`}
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
                      ? '投递许愿签'
                      : fbCategory === 'suggestion'
                        ? '投递至总部信箱'
                        : '提交问题反馈'}
                </Text>
              </View>

              {fbError && (
                <View className='bento-alert is-danger'>
                  <Text>{fbError}</Text>
                </View>
              )}
              {fbMsg && !fbError && (
                <View className='bento-alert is-sage'>
                  <Text>{fbMsg}</Text>
                </View>
              )}
            </View>
          ) : (
            <View className='fb-inbox'>
              {fbLoading ? (
                <View className='bento-empty-hint'>
                  <Text>正在加载回信箱...</Text>
                </View>
              ) : myFeedbacks.length === 0 ? (
                <View className='bento-empty-hint'>
                  <Text>还没有投递过许愿签，去左边写一条吧。</Text>
                </View>
              ) : (
                <View className='fb-list'>
                  {myFeedbacks.map((fb) => (
                    <View className='fb-item' key={fb.id}>
                      <View className='fb-item-head'>
                        <Text className='fb-item-meta'>
                          {fb.feedbackDate} · {catLabelMap[fb.category] || fb.category}
                        </Text>
                        <View className={`fb-status-pill ${fb.replyContent ? 'is-replied' : ''}`}>
                          <Text>
                            {fb.replyContent ? statusLabelMap[fb.status] || '已回信' : '待查收'}
                          </Text>
                        </View>
                      </View>
                      <Text className='fb-user-msg'>{fb.content}</Text>
                      {fb.replyContent ? (
                        <View className='fb-reply-box'>
                          <Text className='fb-reply-kicker'>
                            开发者回信{fb.repliedAt ? ` · ${fb.repliedAt.slice(0, 10)}` : ''}
                          </Text>
                          <Text className='fb-reply-txt'>{fb.replyContent}</Text>
                        </View>
                      ) : (
                        <Text className='fb-waiting'>已投入总部信箱，等待开发者回信...</Text>
                      )}
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}
        </View>
      );
    }

    // 3. 单公司实业档案抽屉（我的实业份子账 → 真金白银账本 → 近 5 年真金去向 → 底部冷静调股）
    const c = getComputedCompany(openSheetId);
    const punchInfo = getActivePunchInfo(c.id);
    const sectorKey = resolvePixelCowSector(c.sector, c.physical.type);
    const slotLabel = punchInfo
      ? `第 ${String(punchInfo.holeNumber).padStart(2, '0')} 孔`
      : '实业档案';
    const heldDays = computePunchDays(punchInfo?.record.date);
    const physicalLine = formatOwnerOutputLine(c);
    const draftNum = Math.max(0, parseInt(draftShares || '0', 10) || 0);
    const previewCompany =
      editingShares && draftNum !== c.shares ? getComputedCompany(c.id, draftNum) : null;
    const divDelta = previewCompany ? previewCompany.dividend - c.dividend : 0;
    const step = c.stepShares || 100;
    const isFin =
      c.physical.type === 'bank' ||
      c.sector.includes('金融') ||
      c.sector.includes('银行') ||
      c.sector.includes('保险');

    const fiveYear = getFiveYearReturn(c.id);
    const safeYearIdx = fiveYear
      ? Math.min(Math.max(selectedReturnIdx, 0), fiveYear.years.length - 1)
      : 0;
    const selectedYearItem = fiveYear ? fiveYear.years[safeYearIdx] : null;
    const maxAnnualReturn = fiveYear
      ? Math.max(
          ...fiveYear.years.map((y) => y.dividendPerShare + y.cancelBuybackPerShare),
          0.01
        )
      : 1;
    const punchDateDisplay = punchInfo?.record.date
      ? punchInfo.record.date.replace(/-/g, '.')
      : '';

    return (
      <View className='company-sheet'>
        {/* 块 1 · 卷宗抬头 */}
        <View className='sheet-header'>
          <View className='sheet-company-head'>
            <View className='co-icon-box'>
              <PixelCowIcon companyId={c.id} sector={sectorKey} size={36} />
            </View>
            <View className='sheet-company-title-wrap'>
              <Text className='sheet-title'>{c.name}</Text>
              <Text className='sheet-sub'>
                {heldDays !== null
                  ? `${slotLabel} · ${c.code} · 已静持 ${heldDays} 天`
                  : `${slotLabel} · ${c.code} · ${c.sector}`}
              </Text>
            </View>
          </View>
          <View className='sheet-close-btn' onClick={closeSheet}>
            <Text>✕</Text>
          </View>
        </View>

        {/* 块 2 · 我的实业份子账（Business First） */}
        <View className='owner-hero-card'>
          <View className='owner-hero-top'>
            <Text className='owner-hero-kicker'>我的实业份子账</Text>
            <Text className='owner-hero-alias'>{c.alias}</Text>
          </View>
          <Text className='owner-hero-output'>
            {c.shares > 0 ? physicalLine : '当前已空仓留席（孔位永久保留）'}
          </Text>
          <View className='owner-hero-foot'>
            <Text className='owner-hero-scale'>每赚 1 亿归你 ¥{c.per100M.toFixed(1)}</Text>
            <Text className='owner-hero-shares'>
              {c.shares > 0 ? `在持 ${c.shares} 股` : '空仓留席'}
            </Text>
          </View>
          {punchInfo?.record.reason && (
            <View className='owner-hero-memo'>
              <Text className='sheet-punch-memo-meta'>
                {punchDateDisplay ? `${punchDateDisplay} 落孔写给自己` : '落孔写给自己'}
              </Text>
              <Text className='sheet-punch-memo-text'>「{punchInfo.record.reason}」</Text>
            </View>
          )}
        </View>

        {/* 块 3 · 真金白银账本（去分析师黑话，只摆现金真相） */}
        <View className='company-ledger-card'>
          <View className='ledger-card-head'>
            <Text className='ledger-card-title'>真金白银账本</Text>
            <Text className='ledger-card-tag'>近四季滚动</Text>
          </View>

          <View className='owner-ledger-rows'>
            <View className='owner-ledger-row'>
              <Text className='owner-ledger-k'>归属营业收入</Text>
              <Text className='owner-ledger-v'>{fmtExact(c.revenue)}</Text>
            </View>
            <View className='owner-ledger-row'>
              <Text className='owner-ledger-k'>归属净利润</Text>
              <Text className='owner-ledger-v'>{fmtExact(c.netProfit)}</Text>
            </View>
            {!isFin && (
              <View className='owner-ledger-row'>
                <Text className='owner-ledger-k'>归属自由现金流</Text>
                <Text className={`owner-ledger-v ${c.dividendWarning ? 'is-warn' : ''}`}>
                  {fmtExact(c.freeCashFlow)}
                </Text>
              </View>
            )}
            <View className='owner-ledger-row is-dividend'>
              <Text className='owner-ledger-k is-dividend'>归属现金分红</Text>
              <Text className='owner-ledger-v is-dividend'>{fmtExact(c.dividend)}</Text>
            </View>
          </View>

          <View className={`ledger-health-note ${c.dividendWarning ? 'is-warn' : ''}`}>
            {c.dividendWarning && <View className='h-dot is-watch' />}
            <Text className={`ledger-health-text ${c.dividendWarning ? 'is-warn' : ''}`}>
              {c.dividendNote}
            </Text>
          </View>
        </View>

        {/* 块 4 · 近 5 年「真金去向」（96px 微柱） */}
        {fiveYear && (
          <View className='capital-alloc-card'>
            <View className='capital-alloc-head'>
              <View>
                <Text className='ledger-card-title'>近 5 年真金去向</Text>
                <Text className='capital-alloc-sub'>2021–2025 每股分红 + 注销回购</Text>
              </View>
              <View className='capital-alloc-total-wrap'>
                <Text className='capital-alloc-total'>¥{fiveYear.fiveYearTotal.toFixed(2)}</Text>
                <Text className='capital-alloc-total-k'>5年每股累计</Text>
              </View>
            </View>

            <View className='capital-bars-grid'>
              {fiveYear.years.map((item, idx) => {
                const total = item.dividendPerShare + item.cancelBuybackPerShare;
                const maxBarPx = 52;
                const totalH =
                  total > 0 ? Math.max(4, Math.round((total / maxAnnualReturn) * maxBarPx)) : 2;
                const buybackH =
                  item.cancelBuybackPerShare > 0
                    ? Math.max(3, Math.round((item.cancelBuybackPerShare / total) * totalH))
                    : 0;
                const divH = Math.max(total > 0 ? 2 : 0, totalH - buybackH);
                const isSelected = idx === safeYearIdx;
                const labelVal = total >= 10 ? total.toFixed(1) : total.toFixed(2);

                return (
                  <View
                    key={item.year}
                    className={`capital-bar-col ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => setSelectedReturnIdx(idx)}
                  >
                    <Text className={`capital-bar-val ${isSelected ? 'is-selected' : ''}`}>
                      {labelVal}
                    </Text>
                    <View className='capital-bar-track'>
                      <View className={`capital-bar-stack ${isSelected ? 'is-selected' : ''}`}>
                        {buybackH > 0 && (
                          <View
                            className='capital-bar-buyback'
                            style={{ height: `${buybackH}px` }}
                          />
                        )}
                        {divH > 0 && (
                          <View
                            className='capital-bar-div'
                            style={{ height: `${divH}px` }}
                          />
                        )}
                      </View>
                    </View>
                    <Text className={`capital-bar-year ${isSelected ? 'is-selected' : ''}`}>
                      {item.year}
                    </Text>
                  </View>
                );
              })}
            </View>

            <View className='capital-alloc-foot'>
              <View className='capital-legend'>
                <View className='capital-legend-item'>
                  <View className='capital-legend-dot is-div' />
                  <Text className='capital-legend-txt'>分红</Text>
                </View>
                <View className='capital-legend-item'>
                  <View className='capital-legend-dot is-buyback' />
                  <Text className='capital-legend-txt'>注销回购</Text>
                </View>
              </View>
              {selectedYearItem && (
                <Text className='capital-detail-readout'>
                  {selectedYearItem.cancelBuybackPerShare > 0
                    ? `${selectedYearItem.year}：分红 ¥${selectedYearItem.dividendPerShare.toFixed(2)} + 回购 ¥${selectedYearItem.cancelBuybackPerShare.toFixed(2)}`
                    : `${selectedYearItem.year}：分红 ¥${selectedYearItem.dividendPerShare.toFixed(2)} · 无注销回购`}
                </Text>
              )}
            </View>

            <View className='ledger-health-note'>
              <Text className='ledger-health-text'>
                {getCapitalAllocationSummary(fiveYear)}
              </Text>
            </View>
          </View>
        )}

        {/* 块 5 · 冷静调股（收在最底端） */}
        <View className='bento-share-card'>
          {shareNotice && !editingShares && (
            <View className='bento-alert is-sage' style={{ marginBottom: '10px' }}>
              <Text>{shareNotice}</Text>
            </View>
          )}

          {!editingShares ? (
            <View
              className='sheet-adjust-trigger'
              onClick={() => {
                setEditingShares(true);
                setConfirmingClear(false);
                setShareNotice('');
                setShareError('');
                setDraftShares(String(c.shares));
              }}
            >
              <Text className='sheet-adjust-trigger-text'>调整持股 / 清仓</Text>
            </View>
          ) : (
            <View className='bento-share-editor is-bottom'>
              <View className='bento-share-editor-head'>
                <Text className='mono-xs'>修改当前持股（{c.shares} 股）</Text>
                <Text
                  className='bento-share-cancel-link'
                  onClick={() => {
                    setEditingShares(false);
                    setConfirmingClear(false);
                    setShareError('');
                    setDraftShares(String(c.shares));
                  }}
                >
                  取消
                </Text>
              </View>

              <View className='bento-share-input-row'>
                <View
                  className='bento-step-btn'
                  onClick={() => {
                    const next = Math.max(0, draftNum - step);
                    setDraftShares(String(next));
                    setShareError('');
                    clearLastActionError();
                  }}
                >
                  <Text>-{step}</Text>
                </View>
                <View className='bento-field-input-wrap is-center'>
                  <Input
                    className='bento-field-input is-center'
                    type='number'
                    placeholder='输入股数'
                    value={draftShares}
                    onInput={(e) => {
                      setDraftShares(e.detail.value || '');
                      setShareError('');
                      clearLastActionError();
                    }}
                  />
                  <Text className='bento-field-unit'>股</Text>
                </View>
                <View
                  className='bento-step-btn'
                  onClick={() => {
                    const next = Math.min(MAX_HOLDING_SHARES, draftNum + step);
                    setDraftShares(String(next));
                    setShareError('');
                    clearLastActionError();
                  }}
                >
                  <Text>+{step}</Text>
                </View>
              </View>

              {previewCompany && (
                <Text className='bento-share-preview'>
                  预计年分红 {fmtExact(previewCompany.dividend)}（
                  {divDelta >= 0 ? '+' : '-'}
                  {fmtExact(Math.abs(divDelta))}）
                </Text>
              )}

              {(shareError || lastActionError) && (
                <View className='bento-alert is-danger' style={{ marginTop: '8px' }}>
                  <Text>{shareError || lastActionError}</Text>
                </View>
              )}

              <View className='bento-share-actions'>
                <View
                  className={`bento-btn is-dark is-flex ${punchBusy ? 'is-disabled' : ''}`}
                  onClick={async () => {
                    if (punchBusy) return;
                    setShareError('');
                    clearLastActionError();
                    if (draftNum === 0) {
                      setConfirmingClear(true);
                      return;
                    }
                    const effectiveMax =
                      c.totalShares > 0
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
                      setShareNotice(`已更新持股为 ${draftNum} 股`);
                    }
                  }}
                >
                  <Text>{punchBusy ? '保存中...' : '保存股数'}</Text>
                </View>
                <View
                  className={`bento-btn is-danger-ghost ${punchBusy ? 'is-disabled' : ''}`}
                  onClick={() => {
                    if (!punchBusy) setConfirmingClear((v) => !v);
                  }}
                >
                  <Text>{confirmingClear ? '取消清仓' : '清仓'}</Text>
                </View>
              </View>

              {confirmingClear && (
                <View className='bento-clear-box'>
                  <Text className='bento-clear-title'>
                    确认清仓至 0 股？（
                    {punchInfo
                      ? `第 ${String(punchInfo.holeNumber).padStart(2, '0')} 孔永久保留`
                      : c.code}
                    ）
                  </Text>
                  <Text className='bento-clear-desc'>
                    清仓后移出在持列表，永久打孔席位仍保留，日后买回不再消耗新孔。
                  </Text>
                  <View className='bento-share-actions' style={{ marginTop: '10px' }}>
                    <View
                      className='bento-btn is-muted is-flex'
                      onClick={() => setConfirmingClear(false)}
                    >
                      <Text>取消</Text>
                    </View>
                    <View
                      className={`bento-btn is-danger is-flex ${punchBusy ? 'is-disabled' : ''}`}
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
                      <Text>确认清仓</Text>
                    </View>
                  </View>
                </View>
              )}
            </View>
          )}
        </View>

        <Text className='sheet-disclaimer'>
          数据均来自上市公司公开披露财报，仅供个人记录参考，不构成投资建议，与所涉上市公司无任何官方关联。
        </Text>
      </View>
    );
  };

  return (
    <View
      className='sheet-backdrop'
      catchMove
      onClick={(e) => {
        if (e.target === e.currentTarget) closeSheet();
      }}
    >
      <View className='sheet-panel'>
        <View className='sheet-grabber-wrap' onClick={closeSheet}>
          <View className='sheet-grabber' />
        </View>
        <ScrollView scrollY className='sheet-scroll'>
          <View className='sheet-content'>
            {renderBody()}
          </View>
        </ScrollView>
      </View>
    </View>
  );
};
