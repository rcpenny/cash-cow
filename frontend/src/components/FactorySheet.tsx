import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Input, Textarea, ScrollView } from '@tarojs/components';
import { apiRequest, ApiError } from '@/platform/request';
import { COMPANIES } from '@/domain/catalog';
import { fmtExact, formatOwnerOutputLine } from '@/domain/calculator';
import {
  fetchCompanyProfile,
  getCachedCompanyProfile,
  type CompanyProfileData,
} from '@/domain/companyProfile';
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

const MIX_SEGMENT_COLORS = ['#1F4E3D', '#6F8B7F', '#C5C2B8'] as const;

function fmtYiCompact(val: number): string {
  const rounded = Math.abs(val) >= 10 ? Math.round(val) : Number(val.toFixed(1));
  return `${rounded.toLocaleString()}亿`;
}

function fmtTableYi(val: number): string {
  if (Math.abs(val) >= 10) return String(Math.round(val));
  return val === 0 ? '0' : val.toFixed(1);
}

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
    mergeCatalogCompanies,
    punchHistory,
    remainingPunches,
    catalogCapWarning,
    lastActionError,
    clearLastActionError,
    clearCatalogCapWarning,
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
  const [showFiveYearTable, setShowFiveYearTable] = useState<boolean>(false);
  const [remoteProfile, setRemoteProfile] = useState<CompanyProfileData | null>(null);
  const [profileLoading, setProfileLoading] = useState<boolean>(false);
  const [profileError, setProfileError] = useState<boolean>(false);
  const [profileReloadTick, setProfileReloadTick] = useState<number>(0);

  const catalogCompaniesRef = useRef<BackendCompany[]>(catalogCompanies);
  catalogCompaniesRef.current = catalogCompanies;

  useEffect(() => {
    setEditingShares(false);
    setConfirmingClear(false);
    setShareNotice('');
    setShareError('');
    setSelectedReturnIdx(4);
    setShowFiveYearTable(false);
    clearLastActionError();
    if (openSheetId && !openSheetId.startsWith('__')) {
      setDraftShares(String(holdings[openSheetId as CompanyId] || 0));
    }
    if (openSheetId !== '__about_feedback__') {
      setFbMsg(null);
      setFbError(null);
    } else {
      setFbTab('write');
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
    if (!openSheetId || openSheetId.startsWith('__')) {
      setRemoteProfile(null);
      setProfileLoading(false);
      setProfileError(false);
      return;
    }
    const cached = getCachedCompanyProfile(openSheetId);
    if (cached) {
      setRemoteProfile(cached);
      setProfileLoading(false);
      setProfileError(false);
      return;
    }
    let cancelled = false;
    setRemoteProfile(null);
    setProfileLoading(true);
    setProfileError(false);
    void fetchCompanyProfile(openSheetId)
      .then((res) => {
        if (!cancelled) {
          setRemoteProfile(res);
          setProfileError(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setProfileError(true);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setProfileLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [openSheetId, profileReloadTick]);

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

    const currentCatalog = catalogCompaniesRef.current;
    if (currentCatalog.length > 0) {
      return currentCatalog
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

    const currentCatalog = catalogCompaniesRef.current;
    const localIds = filterLocalCompanies(q);
    const localItems = localIds.map((id) => {
      const fromCatalog = currentCatalog.find((c) => c.id === id);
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
            mergeCatalogCompanies(res.companies);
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
  }, [openSheetId, searchQuery, mergeCatalogCompanies]);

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
                clearCatalogCapWarning();
              }}
            />
            {trimmedQuery && (
              <View
                className='bento-search-clear'
                onClick={() => {
                  setSearchQuery('');
                  setPendingAddId(null);
                  clearCatalogCapWarning();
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
                const punchRec = punchHistory.find((p) => p.companyId === id);
                const matchedCompany =
                  searchResults.find((item) => item.id === id) ||
                  (punchRec
                    ? ({ id, code: punchRec.code, name: punchRec.name } as BackendCompany)
                    : undefined);
                const c = getComputedCompany(id, undefined, matchedCompany);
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
                            clearCatalogCapWarning();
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
                              onInput={(e) => {
                                setAddSharesText((e.detail.value || '').replace(/[^\d]/g, ''));
                                clearCatalogCapWarning();
                              }}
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

    // 3. 单公司实业档案抽屉（卷宗抬头 → 我的份额黑墨主卡 → 棉纸无框 3 节 → 底部冷静调股）
    const c = getComputedCompany(openSheetId);
    const punchInfo = getActivePunchInfo(c.id);
    const sectorKey = resolvePixelCowSector(c.sector, c.physical.type);
    const holeLabel = punchInfo
      ? `${String(punchInfo.holeNumber).padStart(2, '0')} 孔`
      : null;
    const heldDays = computePunchDays(punchInfo?.record.date);
    const headerSub = holeLabel
      ? heldDays !== null
        ? `${holeLabel} · ${c.code} · 持有 ${heldDays} 天`
        : `${holeLabel} · ${c.code}`
      : `实业档案 · ${c.code}`;
    const physicalLine = formatOwnerOutputLine(c);
    const draftNum = Math.max(0, parseInt(draftShares || '0', 10) || 0);
    const previewCompany =
      editingShares && draftNum !== c.shares ? getComputedCompany(c.id, draftNum) : null;
    const divDelta = previewCompany ? previewCompany.dividend - c.dividend : 0;
    const step = c.stepShares || 100;

    const cachedProfile = getCachedCompanyProfile(c.id);
    const activeProfile =
      cachedProfile ?? (remoteProfile?.companyId === c.id ? remoteProfile : null);
    const onePage = activeProfile?.onePage ?? undefined;
    const fiveYear = activeProfile?.fiveYearReturn ?? undefined;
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
    const hasFiveYearTable = Boolean(onePage && onePage.fiveYear.length > 0);
    const fiveYearRows = onePage ? onePage.fiveYear : [];
    const returnRowLabel =
      onePage && onePage.isFinancial && onePage.allTimeBuybackYi <= 0 ? '分红' : '分红+回购';

    return (
      <View className='company-sheet'>
        {/* 块 1 · 卷宗抬头 */}
        <View className='sheet-header is-company'>
          <View className='sheet-company-head'>
            <View className='co-icon-box is-sheet'>
              <PixelCowIcon companyId={c.id} sector={sectorKey} size={34} />
            </View>
            <View className='sheet-company-title-wrap'>
              <Text className='sheet-title is-inline'>{c.name}</Text>
              <Text className='sheet-sub is-tabular'>{headerSub}</Text>
            </View>
          </View>
          <View className='sheet-close-btn' onClick={closeSheet}>
            <Text>✕</Text>
          </View>
        </View>

        {/* 块 2 · 上半场：我的份额（唯一一张油墨黑主卡） */}
        <View className='owner-hero-card'>
          <View className='owner-hero-top'>
            <Text className='owner-hero-kicker'>我的份额 · 2025</Text>
            <Text className='owner-hero-shares'>
              {c.shares > 0 ? `${c.shares} 股` : '空仓留席'}
            </Text>
          </View>
          <Text className='owner-hero-output'>
            {c.shares > 0 ? physicalLine : '当前已空仓留席（孔位永久保留）'}
          </Text>

          {c.shares > 0 && (
            <View className='owner-hero-ledger'>
              <View className='owner-hero-ledger-col'>
                <Text className='owner-hero-ledger-k'>营收</Text>
                <Text className='owner-hero-ledger-v'>{fmtExact(c.revenue)}</Text>
              </View>
              <View className='owner-hero-ledger-col'>
                <Text className='owner-hero-ledger-k'>净利</Text>
                <Text className='owner-hero-ledger-v'>{fmtExact(c.netProfit)}</Text>
              </View>
              <View className='owner-hero-ledger-col'>
                <Text className='owner-hero-ledger-k'>分红</Text>
                <Text className='owner-hero-ledger-v is-div'>{fmtExact(c.dividend)}</Text>
              </View>
            </View>
          )}

          <View className='owner-hero-foot'>
            <Text className='owner-hero-scale'>每亿归你 ¥{c.per100M.toFixed(1)}</Text>
          </View>
        </View>

        {/* 下半场 · 棉纸无框卷宗 */}
        {profileLoading && !onePage && !fiveYear && (
          <View className='onepage-section is-first'>
            <Text className='onepage-5y-sub'>正在加载公开财报档案...</Text>
          </View>
        )}
        {!profileLoading && !onePage && !fiveYear && profileError && (
          <View className='onepage-section is-first'>
            <View className='onepage-sec-head'>
              <Text className='onepage-5y-sub'>公开财报档案加载失败</Text>
              <View
                className='onepage-5y-toggle'
                onClick={() => setProfileReloadTick((t) => t + 1)}
              >
                <Text className='onepage-5y-toggle-txt'>重试</Text>
              </View>
            </View>
          </View>
        )}

        {/* 块 3 · 上市以来 */}
        {onePage && (
          <View className='onepage-section is-first'>
            <Text className='onepage-sec-title'>上市以来</Text>
            <View className='onepage-alltime-grid'>
              <View className='onepage-alltime-col'>
                <Text className='onepage-alltime-k'>累计回馈</Text>
                <Text className='onepage-alltime-v'>
                  {fmtYiCompact(onePage.allTimeReturnYi)}
                </Text>
                <Text className='onepage-alltime-sub'>
                  {onePage.allTimeBuybackYi > 0
                    ? `含${fmtYiCompact(onePage.allTimeBuybackYi)}回购`
                    : '现金分红'}
                </Text>
              </View>
              <View className='onepage-alltime-col'>
                <Text className='onepage-alltime-k'>累计融资</Text>
                <Text className='onepage-alltime-v'>
                  {fmtYiCompact(onePage.allTimeFinancingYi)}
                </Text>
                <Text className='onepage-alltime-sub'>股权融资</Text>
              </View>
              <View className='onepage-alltime-col'>
                <Text className='onepage-alltime-k'>回报倍数</Text>
                <Text className='onepage-alltime-v is-oak'>
                  {onePage.returnToFinancing.toFixed(1)}x
                </Text>
                <Text className='onepage-alltime-sub'>回馈/融资</Text>
              </View>
            </View>
          </View>
        )}

        {/* 块 4 · 主营构成 */}
        {onePage && onePage.revenueMix.length > 0 && (
          <View className='onepage-section'>
            <View className='onepage-sec-head'>
              <Text className='onepage-sec-title is-inline'>主营构成</Text>
              <Text className='onepage-sec-meta'>{onePage.mixYear}</Text>
            </View>
            <View className='onepage-mix-bar'>
              {onePage.revenueMix.map((seg, idx) => (
                <View
                  key={`${seg.name}-${idx}`}
                  className='onepage-mix-seg'
                  style={{
                    flex: `${seg.pct} 1 0%`,
                    backgroundColor: MIX_SEGMENT_COLORS[idx % MIX_SEGMENT_COLORS.length],
                  }}
                />
              ))}
            </View>
            <View className='onepage-mix-legend'>
              {onePage.revenueMix.map((seg, idx) => (
                <View key={`${seg.name}-${idx}`} className='onepage-mix-item'>
                  <View
                    className='onepage-mix-dot'
                    style={{
                      backgroundColor: MIX_SEGMENT_COLORS[idx % MIX_SEGMENT_COLORS.length],
                    }}
                  />
                  <Text className='onepage-mix-txt'>
                    {seg.name} {seg.pct.toFixed(1)}%
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* 块 5 · 公司 5 年（默认每股分红回购微柱，按需展开 5 年亿元细线纸表） */}
        {(fiveYear || hasFiveYearTable) && (
          <View className='onepage-section'>
            <View className='onepage-sec-head'>
              <View className='onepage-5y-title-wrap'>
                <Text className='onepage-sec-title is-inline'>公司 5 年</Text>
                <Text className='onepage-5y-sub'>
                  {showFiveYearTable && hasFiveYearTable
                    ? '2021–2025 公开年报'
                    : '每股分红与回购'}
                </Text>
              </View>
              {hasFiveYearTable && (
                <View
                  className='onepage-5y-toggle'
                  onClick={() => setShowFiveYearTable((v) => !v)}
                >
                  <Text className='onepage-5y-toggle-txt'>
                    {showFiveYearTable ? '收起 ▴' : '5 年财报 ▾'}
                  </Text>
                </View>
              )}
            </View>

            {(!showFiveYearTable || !hasFiveYearTable) && fiveYear ? (
              <View className='onepage-compact-wrap'>
                <View className='onepage-bars-row'>
                  {fiveYear.years.map((item, idx) => {
                    const total = item.dividendPerShare + item.cancelBuybackPerShare;
                    const maxBarPx = 42;
                    const totalH =
                      total > 0 ? Math.max(8, Math.round((total / maxAnnualReturn) * maxBarPx)) : 4;
                    const buybackH =
                      item.cancelBuybackPerShare > 0
                        ? Math.max(4, Math.round((item.cancelBuybackPerShare / total) * totalH))
                        : 0;
                    const divH =
                      item.dividendPerShare > 0
                        ? Math.max(4, totalH - buybackH)
                        : total === 0
                          ? 4
                          : 0;
                    const isSelected = idx === safeYearIdx;

                    return (
                      <View
                        key={item.year}
                        className={`onepage-bar-col ${isSelected ? 'is-selected' : ''}`}
                        onClick={() => setSelectedReturnIdx(idx)}
                      >
                        <View className={`onepage-bar-stack ${isSelected ? 'is-selected' : ''}`}>
                          {buybackH > 0 && (
                            <View
                              className='onepage-bar-buyback'
                              style={{ height: `${buybackH}px` }}
                            />
                          )}
                          {divH > 0 && (
                            <View
                              className={`onepage-bar-div ${isSelected ? 'is-selected' : ''}`}
                              style={{ height: `${divH}px` }}
                            />
                          )}
                        </View>
                        <Text className={`onepage-bar-year ${isSelected ? 'is-selected' : ''}`}>
                          {item.year}
                        </Text>
                      </View>
                    );
                  })}
                </View>

                <View className='onepage-bars-foot'>
                  {selectedYearItem && (
                    <Text className='onepage-bars-readout'>
                      {selectedYearItem.cancelBuybackPerShare > 0
                        ? `${selectedYearItem.year} 每股分红 ¥${selectedYearItem.dividendPerShare.toFixed(2)} · 回购 ¥${selectedYearItem.cancelBuybackPerShare.toFixed(2)}`
                        : `${selectedYearItem.year} 每股分红 ¥${selectedYearItem.dividendPerShare.toFixed(2)}`}
                    </Text>
                  )}
                  <Text className='onepage-bars-sum'>
                    5年 ¥{fiveYear.fiveYearTotal.toFixed(1)}/股
                  </Text>
                </View>
              </View>
            ) : (
              hasFiveYearTable && (
                <View className='onepage-tbl'>
                  <View className='onepage-tbl-head'>
                    <Text className='onepage-tbl-th is-label'>亿元</Text>
                    {fiveYearRows.map((row, idx) => (
                      <Text
                        key={row.year}
                        className={`onepage-tbl-th ${
                          idx === fiveYearRows.length - 1 ? 'is-latest' : ''
                        }`}
                      >
                        {String(row.year).slice(-2)}
                      </Text>
                    ))}
                  </View>

                  <View className='onepage-tbl-row'>
                    <Text className='onepage-tbl-label'>营收</Text>
                    {fiveYearRows.map((row, idx) => (
                      <Text
                        key={row.year}
                        className={`onepage-tbl-val ${
                          row.revenueYi < 0
                            ? 'is-neg'
                            : idx === fiveYearRows.length - 1
                              ? 'is-latest'
                              : ''
                        }`}
                      >
                        {fmtTableYi(row.revenueYi)}
                      </Text>
                    ))}
                  </View>

                  <View className='onepage-tbl-row'>
                    <Text className='onepage-tbl-label'>净利</Text>
                    {fiveYearRows.map((row, idx) => (
                      <Text
                        key={row.year}
                        className={`onepage-tbl-val ${
                          row.netProfitYi < 0
                            ? 'is-neg'
                            : idx === fiveYearRows.length - 1
                              ? 'is-latest'
                              : ''
                        }`}
                      >
                        {fmtTableYi(row.netProfitYi)}
                      </Text>
                    ))}
                  </View>

                  {onePage && !onePage.isFinancial && (
                    <View className='onepage-tbl-row'>
                      <Text className='onepage-tbl-label'>自由现金流</Text>
                      {fiveYearRows.map((row, idx) => {
                        const val = row.fcfYi;
                        return (
                          <Text
                            key={row.year}
                            className={`onepage-tbl-val ${
                              val !== null && val < 0
                                ? 'is-neg'
                                : idx === fiveYearRows.length - 1
                                  ? 'is-latest'
                                  : ''
                            }`}
                          >
                            {val === null ? '—' : fmtTableYi(val)}
                          </Text>
                        );
                      })}
                    </View>
                  )}

                  <View className='onepage-tbl-row is-last is-green'>
                    <Text className='onepage-tbl-label is-green'>{returnRowLabel}</Text>
                    {fiveYearRows.map((row) => (
                      <Text key={row.year} className='onepage-tbl-val is-green'>
                        {fmtTableYi(row.returnYi)}
                      </Text>
                    ))}
                  </View>
                </View>
              )
            )}
          </View>
        )}

        {/* 块 6 · 底部冷静调股（默认极简居中下划线，点开即展开） */}
        <View className='sheet-adjust-section'>
          {shareNotice && !editingShares && (
            <View className='bento-alert is-sage' style={{ marginBottom: '10px', marginTop: '0px' }}>
              <Text>{shareNotice}</Text>
            </View>
          )}

          {!editingShares ? (
            <View className='sheet-adjust-center'>
              <View
                className='sheet-adjust-link-btn'
                onClick={() => {
                  setEditingShares(true);
                  setConfirmingClear(false);
                  setShareNotice('');
                  setShareError('');
                  setDraftShares(String(c.shares));
                }}
              >
                <Text className='sheet-adjust-link-txt'>
                  {c.shares > 0 ? '调股 / 清仓' : '买回加仓'}
                </Text>
              </View>
            </View>
          ) : (
            <View className='sheet-editor-box'>
              <View className='bento-share-editor is-bottom'>
                <View className='bento-share-editor-head'>
                  <Text className='mono-xs'>修改持股（当前 {c.shares} 股）</Text>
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
                    className='bento-step-btn is-paper'
                    onClick={() => {
                      const next = Math.max(0, draftNum - step);
                      setDraftShares(String(next));
                      setShareError('');
                      clearLastActionError();
                    }}
                  >
                    <Text>-{step}</Text>
                  </View>
                  <View className='bento-field-input-wrap is-center is-paper'>
                    <Input
                      className='bento-field-input is-center'
                      type='number'
                      placeholder='输入股数'
                      value={draftShares}
                      onInput={(e) => {
                        setDraftShares((e.detail.value || '').replace(/[^\d]/g, ''));
                        setShareError('');
                        clearLastActionError();
                      }}
                    />
                    <Text className='bento-field-unit'>股</Text>
                  </View>
                  <View
                    className='bento-step-btn is-paper'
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
                        if (c.shares === 0) {
                          setShareError('请输入大于 0 的持股数');
                          return;
                        }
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
                  {c.shares > 0 && (
                    <View
                      className={`bento-btn is-danger-ghost ${punchBusy ? 'is-disabled' : ''}`}
                      onClick={() => {
                        if (!punchBusy) setConfirmingClear((v) => !v);
                      }}
                    >
                      <Text>{confirmingClear ? '取消清仓' : '清仓'}</Text>
                    </View>
                  )}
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
            </View>
          )}
        </View>

        <Text className='sheet-disclaimer'>
          数据取自上市公司公开财报，仅供个人记录，不构成投资建议。
        </Text>
      </View>
    );
  };

  return (
    <View
      className='sheet-backdrop'
      catchMove
      onClick={closeSheet}
    >
      <View className='sheet-panel' onClick={(e) => e.stopPropagation()}>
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
