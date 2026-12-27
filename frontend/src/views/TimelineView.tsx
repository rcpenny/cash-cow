import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView } from '@tarojs/components';
import { apiRequest } from '@/platform/request';
import type {
  BackendEventFeedItem,
  BackendEventsResponse,
  EventCategory,
} from '@/domain/types';
import { useGroupStore } from '@/store/GroupContext';
import { MacTerminal } from '@/components/MacPrimitives';

const CATEGORY_BADGE_MAP: Record<EventCategory, string> = {
  capital: 'CAPITAL',
  product: 'PRODUCT',
  mgmt: 'MGMT',
};

export const TimelineView: React.FC = () => {
  const { holdings, openSheet } = useGroupStore();
  const [events, setEvents] = useState<BackendEventFeedItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const [reloadTick, setReloadTick] = useState<number>(0);
  const holdingsKey = JSON.stringify(holdings);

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
    <View className='view active timeline-view'>
      <MacTerminal
        title='OAKTREE · 集团经营电报'
        badge={loading ? 'SYNCING...' : `${String(events.length).padStart(2, '0')} ITEMS`}
        isLedger
        ventsCount={22}
        className='timeline-crt-terminal'
      >
        <ScrollView scrollY className='crt-dispatch-scroll'>
          {loading ? (
            <View className='crt-dispatch-empty'>
              <Text>&gt; RECEIVING DISPATCHES...</Text>
              <View className='mac-cursor' />
            </View>
          ) : errorMsg ? (
            <View className='crt-dispatch-empty is-warn'>
              <Text>! {errorMsg}</Text>
              <View className='crt-cmd-btn' style={{ marginTop: '10px' }} onClick={retryLoad}>
                <Text>[ 重试 ]</Text>
              </View>
            </View>
          ) : events.length === 0 ? (
            <View className='crt-dispatch-empty'>
              <Text>&gt; NO DISPATCHES · 仅展示当前持仓公司动态</Text>
              <View className='mac-cursor' />
            </View>
          ) : (
            <View className='crt-dispatch-list'>
              {events.map((ev) => (
                <View className='crt-dispatch-item' key={ev.id}>
                  <View className='crt-dispatch-head'>
                    <View
                      className='crt-dispatch-company'
                      onClick={() => openSheet(ev.companyId)}
                    >
                      <Text className='crt-dispatch-name'>{ev.companyName}</Text>
                      <Text className='crt-dispatch-code'>{ev.companyCode}</Text>
                    </View>
                    <View className='crt-dispatch-meta'>
                      <Text className='crt-dispatch-date'>{ev.eventDate}</Text>
                      <Text className={`crt-dispatch-tag is-${ev.category}`}>
                        {CATEGORY_BADGE_MAP[ev.category]}
                      </Text>
                    </View>
                  </View>

                  <View className='crt-dispatch-fact'>
                    <Text>{ev.factSummary}</Text>
                  </View>

                  <View className='crt-dispatch-take'>
                    <Text>{ev.ownerTake}</Text>
                  </View>

                  {ev.userImpactText && (
                    <View className='crt-dispatch-impact'>
                      <Text>&gt; {ev.userImpactText}</Text>
                    </View>
                  )}

                  <View className='crt-dispatch-foot'>
                    <Text className='crt-dispatch-src'>SRC: {ev.sourceName}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </MacTerminal>
    </View>
  );
};
