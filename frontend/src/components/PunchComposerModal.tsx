import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, Input } from '@tarojs/components';
import { ALL_CATALOG_IDS, COMPANIES } from '@/domain/catalog';
import { MAX_BUY_REASON_CHARS } from '@/domain/punchCard';
import type { CompanyId } from '@/domain/types';
import { useGroupStore } from '@/store/GroupContext';
import { triggerHaptic } from '@/platform/haptic';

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

  const [query, setQuery] = useState<string>('');
  const [selectedId, setSelectedId] = useState<CompanyId | null>(availableIds[0] || null);
  const [sharesInput, setSharesInput] = useState<string>('');
  const [buyReason, setBuyReason] = useState<string>('');

  useEffect(() => {
    if (!showComposer) return;
    const first = availableIds[0] || null;
    setQuery('');
    setSelectedId(first);
    if (first) {
      const c = COMPANIES[first];
      setSharesInput(String(c.demoAddShares || c.defaultShares || c.stepShares));
    } else {
      setSharesInput('');
    }
    setBuyReason('');
    clearPunchError();
  }, [showComposer]); // eslint-disable-line react-hooks/exhaustive-deps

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
  const defaultShares = selectedCompany
    ? selectedCompany.demoAddShares || selectedCompany.defaultShares || selectedCompany.stepShares
    : 100;
  const parsedShares = Math.max(0, Math.round(Number(sharesInput) || 0));
  const reasonChars = [...buyReason.trim()].length;
  const reasonTooLong = reasonChars > MAX_BUY_REASON_CHARS;

  const handleSelect = (id: CompanyId) => {
    if (order.includes(id)) return;
    setSelectedId(id);
    const c = COMPANIES[id];
    setSharesInput(String(c.demoAddShares || c.defaultShares || c.stepShares));
    clearPunchError();
    triggerHaptic('light');
  };

  const handleSubmit = async () => {
    if (punchBusy || reasonTooLong || !selectedId || order.includes(selectedId)) return;
    const finalShares = parsedShares > 0 ? parsedShares : defaultShares;
    await addCompany(selectedId, {
      shares: finalShares,
      buyReason: buyReason.trim(),
    });
  };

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

            {/* 无公仔剧透的纯文字 + 代码搜索列表 */}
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

            <View className='composer-form-card'>
              <View className='composer-field-row'>
                <Text className='composer-field-label'>持股数</Text>
                <Input
                  className='composer-shares-input'
                  type='number'
                  value={sharesInput}
                  placeholder={String(defaultShares)}
                  onInput={(e) => setSharesInput(e.detail.value)}
                />
              </View>

              <View className='composer-reason-block'>
                <View className='composer-reason-head'>
                  <Text className='composer-field-label'>买入理由（选填）</Text>
                  <Text className={`reason-counter ${reasonTooLong ? 'over' : ''}`}>
                    {reasonChars}/{MAX_BUY_REASON_CHARS}
                  </Text>
                </View>
                <Input
                  className='composer-reason-single'
                  value={buyReason}
                  maxlength={MAX_BUY_REASON_CHARS + 20}
                  placeholder='写给未来的自己…'
                  onInput={(e) => setBuyReason(e.detail.value)}
                />
              </View>
            </View>

            {punchError && (
              <View className='punch-error-banner'>{punchError.message}</View>
            )}

            <View
              className={`hq-cta-btn ${
                punchBusy || reasonTooLong || !selectedCompany ? 'disabled' : ''
              }`}
              onClick={() => void handleSubmit()}
            >
              {punchBusy
                ? '打孔中…'
                : selectedCompany
                  ? `打孔 · ${selectedCompany.name}`
                  : '请选择公司'}
            </View>
          </>
        )}
      </View>
    </View>
  );
};
