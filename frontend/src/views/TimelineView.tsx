import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, Image } from '@tarojs/components';
import { apiRequest } from '@/platform/request';
import type {
  BackendEventFeedItem,
  BackendEventsResponse,
  EventCategory,
} from '@/domain/types';
import { useGroupStore } from '@/store/GroupContext';
import { PixelCowIcon, resolvePixelCowSector } from '@/components/PixelCowIcon';
import oaktreeEmblem from '@/assets/oaktree-club-emblem.png';

function resolveEventTag(ev: BackendEventFeedItem): { label: string; tone: EventCategory } {
  const text = `${ev.factSummary || ''} ${ev.ownerTake || ''}`;
  if (ev.category === 'capital') {
    if (text.includes('回购') || text.includes('注销')) {
      return { label: '回购', tone: 'capital' };
    }
    return { label: '分红', tone: 'capital' };
  }
  if (ev.category === 'product') {
    if (text.includes('季报') || text.includes('年报') || text.includes('财报') || text.includes('营收')) {
      return { label: '财报', tone: 'product' };
    }
    return { label: '经营', tone: 'product' };
  }
  return { label: '治理', tone: 'mgmt' };
}

export const TimelineView: React.FC = () => {
  const { holdings, openSheet, getComputedCompany } = useGroupStore();
  const [events, setEvents] = useState<BackendEventFeedItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [reloadTick, setReloadTick] = useState<number>(0);

  const holdingsKey = JSON.stringify(holdings);
  const hasHoldings = Object.values(holdings).some((s) => (s || 0) > 0);

  const retryLoad = useCallback(() => {
    setReloadTick((n) => n + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setErrorMsg('');

    apiRequest<BackendEventsResponse>({
      path: '/api/v1/events',
      method: 'GET',
    })
      .then((res) => {
        if (cancelled) return;
        setEvents(Array.isArray(res?.events) ? res.events : []);
      })
      .catch(() => {
        if (!cancelled) {
          setEvents([]);
          setErrorMsg('无法连接后端动态服务');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [holdingsKey, reloadTick]);

  return (
    <View className='bento-page'>
      <View className='tl-hero'>
        <View>
          <Text className='mono-xs tl-kicker'>DISPATCHES // 14 DAYS</Text>
          <Text className='tl-title'>集团经营电报</Text>
        </View>
        <View className='tl-count-pill'>
          <Text>{loading ? '同步中' : `${events.length} 条`}</Text>
        </View>
      </View>

      {loading ? (
        <View className='tl-empty-card'>
          <Image className='tl-empty-emblem' src={oaktreeEmblem} mode='aspectFit' />
          <Text className='tl-empty-title'>正在接收最新公告...</Text>
        </View>
      ) : errorMsg ? (
        <View className='tl-empty-card'>
          <Text className='tl-empty-title'>{errorMsg}</Text>
          <View className='bento-btn is-dark' style={{ marginTop: '14px' }} onClick={retryLoad}>
            <Text>重新加载</Text>
          </View>
        </View>
      ) : !hasHoldings ? (
        <View className='tl-empty-card'>
          <Image className='tl-empty-emblem' src={oaktreeEmblem} mode='aspectFit' />
          <Text className='tl-empty-title'>尚未收录在持实业</Text>
          <Text className='tl-empty-sub'>
            收录你的第一家现金牛后，这里将只推送名下公司的重大分红、回购与财报电报。
          </Text>
          <View
            className='bento-btn is-dark'
            style={{ marginTop: '14px' }}
            onClick={() => openSheet('__company_catalog__')}
          >
            <Text>去打孔收录</Text>
          </View>
        </View>
      ) : events.length === 0 ? (
        <View className='tl-empty-card'>
          <Image className='tl-empty-emblem' src={oaktreeEmblem} mode='aspectFit' />
          <Text className='tl-empty-title'>近 14 日无重大法定公告</Text>
          <Text className='tl-empty-sub'>好公司大多数日子都在安静赚钱。</Text>
        </View>
      ) : (
        <View className='tl-list'>
          {events.map((ev) => {
            const tag = resolveEventTag(ev);
            const comp = getComputedCompany(ev.companyId);
            const sectorKey = resolvePixelCowSector(comp.sector, comp.physical.type);
            return (
              <View className='tl-card' key={ev.id}>
                <View className='tl-card-head'>
                  <View
                    className='tl-company-row'
                    onClick={() => openSheet(ev.companyId)}
                  >
                    <View className='tl-icon-wrap'>
                      <PixelCowIcon companyId={ev.companyId} sector={sectorKey} size={24} />
                    </View>
                    <View>
                      <Text className='tl-company-name'>{ev.companyName}</Text>
                      <Text className='tl-company-code'>{ev.companyCode}</Text>
                    </View>
                  </View>
                  <View className='tl-meta'>
                    <Text className='tl-date'>{ev.eventDate}</Text>
                    <View className={`tl-tag is-${tag.tone}`}>
                      <Text>{tag.label}</Text>
                    </View>
                  </View>
                </View>

                <Text className='tl-fact'>{ev.factSummary}</Text>

                {ev.ownerTake && (
                  <Text className='tl-take'>{ev.ownerTake}</Text>
                )}

                {ev.userImpactText && (
                  <View className='tl-impact'>
                    <Text className='tl-impact-text'>{ev.userImpactText}</Text>
                  </View>
                )}

                <View className='tl-foot'>
                  <Text className='tl-src'>来源：{ev.sourceName}</Text>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
};
