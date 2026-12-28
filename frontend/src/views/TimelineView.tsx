import React from 'react';
import { View, Text, Image } from '@tarojs/components';
import type { BackendEventFeedItem, EventCategory } from '@/domain/types';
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
  const {
    holdings,
    recentEvents,
    eventsLoading,
    eventsError,
    reloadEvents,
    openSheet,
    getComputedCompany,
  } = useGroupStore();

  const hasHoldings = Object.values(holdings).some((s) => Number(s) > 0);

  return (
    <View className='bento-page'>
      <View className='tl-header'>
        <Text className='tl-title'>实业电报</Text>
        <Text className='tl-window'>近 14 日法定大事</Text>
      </View>

      {eventsLoading ? (
        <View className='tl-empty-card'>
          <Image className='tl-empty-emblem' src={oaktreeEmblem} mode='aspectFit' />
          <Text className='tl-empty-title'>正在接收最新公告...</Text>
        </View>
      ) : eventsError ? (
        <View className='tl-empty-card'>
          <Text className='tl-empty-title'>{eventsError}</Text>
          <View className='bento-btn is-dark' style={{ marginTop: '14px' }} onClick={reloadEvents}>
            <Text>重新加载</Text>
          </View>
        </View>
      ) : !hasHoldings ? (
        <View className='tl-empty-card'>
          <Image className='tl-empty-emblem' src={oaktreeEmblem} mode='aspectFit' />
          <Text className='tl-empty-title'>尚未收录在持实业</Text>
          <Text className='tl-empty-sub'>打孔收录你持有的公司后，将自动为你汇总近 14 日分红、回购与财报公告。</Text>
          <View
            className='bento-btn is-dark'
            style={{ marginTop: '16px' }}
            onClick={() => openSheet('__company_catalog__')}
          >
            <Text>去打孔收录</Text>
          </View>
        </View>
      ) : recentEvents.length === 0 ? (
        <View className='tl-empty-card'>
          <Image className='tl-empty-emblem' src={oaktreeEmblem} mode='aspectFit' />
          <Text className='tl-empty-title'>近 14 日无重大法定公告</Text>
          <Text className='tl-empty-sub'>好公司大多数日子都在安静赚钱。</Text>
        </View>
      ) : (
        <View className='tl-list'>
          {recentEvents.map((ev) => {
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
