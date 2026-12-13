import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, Input } from '@tarojs/components';
import { ALL_CATALOG_IDS, COMPANIES } from '@/domain/catalog';
import { MAX_BUY_REASON_CHARS, MIN_PUNCH_SHARES } from '@/domain/punchCard';
import type { CompanyId } from '@/domain/types';
import { useGroupStore } from '@/store/GroupContext';
import { triggerHaptic } from '@/platform/haptic';

const QUICK_SHARES = [100, 500, 1000];

function normalizeTicker(code: string): string {
  return code.toLowerCase().replace(/\.(sh|sz|hk)$/i, '').replace(/^0+/, '');
}

const SearchIcon: React.FC = () => (
  <svg
    className='composer-search-svg'
    viewBox='0 0 20 20'
    fill='none'
    aria-hidden='true'
  >
    <circle
      cx='9'
      cy='9'
      r='5.75'
      stroke='currentColor'
      strokeWidth='1.6'
    />
    <path
      d='M13.5 13.5L17 17'
      stroke='currentColor'
      strokeWidth='1.6'
      strokeLinecap='round'
    />
  </svg>
);

const CheckIcon: React.FC = () => (
  <svg
    className='composer-check-svg'
    viewBox='0 0 16 16'
    fill='none'
    aria-hidden='true'
  >
    <path
      d='M3.8 8.3L6.6 11.1L12.4 5.1'
      stroke='currentColor'
      strokeWidth='1.9'
      strokeLinecap='round'
      strokeLinejoin='round'
    />
  </svg>
);

export const PunchComposerModal: React.FC = () => {
  const {
    showComposer,
    order,
    punchHistory,
    punchBusy,
    punchError,
    addCompany,
    closeComposer,
    clearPunchError,
  } = useGroupStore();

  const availableIds = useMemo(
    () => ALL_CATALOG_IDS.filter((id) => !order.includes(id)),
    [order]
  );

  // 不预设任何默认公司、不预填默认股数，让用户有意识地做出每一次打孔决策
  const [query, setQuery] = useState<string>('');
  const [selectedId, setSelectedId] = useState<CompanyId | null>(null);
  const [sharesInput, setSharesInput] = useState<string>('');
  const [sharesTouched, setSharesTouched] = useState<boolean>(false);
  const [buyReason, setBuyReason] = useState<string>('');

  useEffect(() => {
    if (!showComposer) return;
    setQuery('');
    setSelectedId(null);
    setSharesInput('');
    setSharesTouched(false);
    setBuyReason('');
    clearPunchError();
  }, [showComposer, clearPunchError]);

  const filteredIds = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ALL_CATALOG_IDS;
    const qNorm = normalizeTicker(q);
    return ALL_CATALOG_IDS.filter((id) => {
      const c = COMPANIES[id];
      const codeLower = c.code.toLowerCase();
      const codeNorm = normalizeTicker(c.code);
      return (
        c.name.toLowerCase().includes(q) ||
        c.alias.toLowerCase().includes(q) ||
        c.sector.toLowerCase().includes(q) ||
        codeLower.includes(q) ||
        (qNorm.length > 0 && codeNorm.includes(qNorm))
      );
    });
  }, [query]);

  if (!showComposer) return null;

  const nextHoleNum = punchHistory.length + 1;
  const selectedCompany = selectedId ? COMPANIES[selectedId] : null;
  const trimmedShares = sharesInput.trim();
  const parsedShares = trimmedShares === '' ? 0 : Math.max(0, Math.floor(Number(trimmedShares) || 0));
  const sharesValid = parsedShares >= MIN_PUNCH_SHARES;
  const showSharesHint =
    (trimmedShares !== '' && parsedShares < MIN_PUNCH_SHARES) ||
    (sharesTouched && !sharesValid);

  const reasonChars = [...buyReason.trim()].length;
  const reasonTooLong = reasonChars > MAX_BUY_REASON_CHARS;
  const canSubmit =
    !punchBusy && Boolean(selectedCompany) && sharesValid && !reasonTooLong;

  const handleSelect = (id: CompanyId) => {
    if (order.includes(id)) return;
    setSelectedId(id);
    clearPunchError();
    triggerHaptic('light');
  };

  const handleSharesChange = (val: string) => {
    const digitsOnly = val.replace(/[^\d]/g, '');
    setSharesInput(digitsOnly);
    setSharesTouched(true);
    clearPunchError();
  };

  const handleQuickShares = (val: number) => {
    setSharesInput(String(val));
    setSharesTouched(true);
    clearPunchError();
    triggerHaptic('light');
  };

  const handleSubmit = async () => {
    setSharesTouched(true);
    if (!canSubmit || !selectedId) return;
    await addCompany(selectedId, {
      shares: parsedShares,
      buyReason: buyReason.trim(),
    });
  };

  const ctaLabel = punchBusy
    ? '打孔中…'
    : !selectedCompany
      ? '选择一家公司'
      : !sharesValid
        ? `请填写至少 ${MIN_PUNCH_SHARES} 股`
        : `打孔 · ${selectedCompany.name}`;

  return (
    <View
      className='punch-modal-backdrop composer-backdrop'
      onClick={(e) => {
        if (e.target === e.currentTarget && !punchBusy) closeComposer();
      }}
    >
      <View className='composer-sheet'>
        <View className='composer-head'>
          <View className='composer-title'>第 {nextHoleNum} 孔</View>
          <View className='sheet-close-btn' onClick={closeComposer}>
            ✕
          </View>
        </View>

        {availableIds.length === 0 ? (
          <View className='callout-box'>名录公司已全部在柜</View>
        ) : (
          <>
            {/* Apple 风格公司名称 / 股票代码搜索栏 */}
            <View className='composer-search-bar'>
              <SearchIcon />
              <Input
                className='composer-search-input'
                value={query}
                placeholder='搜索公司名称或股票代码，如 茅台 / 600519'
                onInput={(e) => setQuery(e.detail.value)}
              />
              {query.length > 0 && (
                <View
                  className='composer-search-clear'
                  onClick={() => setQuery('')}
                >
                  ✕
                </View>
              )}
            </View>

            {/* 无公仔剧透的纯文字 + 代码搜索列表（隐藏生硬滚动条 + 底部渐隐提示） */}
            <View className='composer-list-wrap'>
              <View className='composer-list-box'>
                {filteredIds.length === 0 ? (
                  <View className='composer-empty-state'>未找到匹配公司</View>
                ) : (
                  filteredIds.map((id) => {
                    const c = COMPANIES[id];
                    const inCabinet = order.includes(id);
                    const isSelected = !inCabinet && selectedId === id;
                    return (
                      <View
                        key={id}
                        className={`composer-list-row ${isSelected ? 'selected' : ''} ${
                          inCabinet ? 'disabled' : ''
                        }`}
                        onClick={() => handleSelect(id)}
                      >
                        <View className='composer-row-main'>
                          <View className='composer-row-title-line'>
                            <Text className='composer-row-name'>{c.name}</Text>
                            <Text className='composer-row-code'>{c.code}</Text>
                          </View>
                          <Text className='composer-row-sector'>{c.sector}</Text>
                        </View>
                        <View className='composer-row-right'>
                          {inCabinet ? (
                            <Text className='composer-row-in-cabinet'>已在柜</Text>
                          ) : (
                            <View
                              className={`composer-row-check ${isSelected ? 'checked' : ''}`}
                            >
                              {isSelected && <CheckIcon />}
                            </View>
                          )}
                        </View>
                      </View>
                    );
                  })
                )}
              </View>
              {filteredIds.length > 4 && <View className='composer-list-fade' />}
            </View>

            <View className='composer-form-card'>
              {/* 持股数：默认 0 + 股单位后缀 + ≥100 股校验 + 快捷填充胶囊 */}
              <View className='composer-shares-section'>
                <View className='composer-field-row'>
                  <Text className='composer-field-label'>持股数</Text>
                  <View className={`composer-shares-field ${showSharesHint ? 'invalid' : ''}`}>
                    <Input
                      className='composer-shares-input'
                      type='number'
                      value={sharesInput}
                      placeholder='0'
                      onInput={(e) => handleSharesChange(e.detail.value)}
                    />
                    <Text className='composer-shares-unit'>股</Text>
                  </View>
                </View>

                <View className='composer-shares-subrow'>
                  <View className='composer-quick-pills'>
                    {QUICK_SHARES.map((amt) => (
                      <View
                        key={amt}
                        className={`composer-quick-pill ${parsedShares === amt ? 'active' : ''}`}
                        onClick={() => handleQuickShares(amt)}
                      >
                        {amt} 股
                      </View>
                    ))}
                  </View>
                  {showSharesHint && (
                    <Text className='composer-shares-error'>至少 100 股（1 手起）</Text>
                  )}
                </View>
              </View>

              {/* 投资备忘（选填）：克制温和，输入时才显示字数计数 */}
              <View className='composer-reason-block'>
                <View className='composer-reason-head'>
                  <View className='composer-reason-title-wrap'>
                    <Text className='composer-field-label'>投资备忘</Text>
                    <Text className='composer-optional-pill'>选填</Text>
                  </View>
                  {buyReason.length > 0 && (
                    <Text className={`reason-counter ${reasonTooLong ? 'over' : ''}`}>
                      {reasonChars}/{MAX_BUY_REASON_CHARS}
                    </Text>
                  )}
                </View>
                <Input
                  className='composer-reason-single'
                  value={buyReason}
                  maxlength={MAX_BUY_REASON_CHARS + 20}
                  placeholder='为什么愿意拿它十年？'
                  onInput={(e) => setBuyReason(e.detail.value)}
                />
              </View>
            </View>

            {punchError && (
              <View className='punch-error-banner'>{punchError.message}</View>
            )}

            <View
              className={`hq-cta-btn ${!canSubmit ? 'disabled' : ''}`}
              onClick={() => void handleSubmit()}
            >
              {ctaLabel}
            </View>
          </>
        )}
      </View>
    </View>
  );
};
