import React, { useMemo, useRef } from 'react';
import Taro from '@tarojs/taro';
import { View, Text, Image } from '@tarojs/components';
import { useGroupStore } from '@/store/GroupContext';
import type { TabKey } from '@/domain/types';
import { HomeView } from '@/views/HomeView';
import { WarehouseView } from '@/views/WarehouseView';
import { TimelineView } from '@/views/TimelineView';
import { FactorySheet } from '@/components/FactorySheet';
import oaktreeEmblem from '@/assets/oaktree-club-emblem.png';

const IS_WEAPP = process.env.TARO_ENV === 'weapp';

const DOCK_TABS: Array<{ key: TabKey; label: string }> = [
  { key: 'ledger', label: '总账' },
  { key: 'warehouse', label: '仓库' },
  { key: 'timeline', label: '电报' },
];

export default function IndexPage() {
  const { activeTab, setActiveTab, backendStatus, retryBootstrap, unreadReplyCount } = useGroupStore();
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const weappNavStyle = useMemo<React.CSSProperties | undefined>(() => {
    if (!IS_WEAPP) return undefined;
    try {
      const menuRect = Taro.getMenuButtonBoundingClientRect?.();
      if (menuRect && menuRect.top > 0 && menuRect.height > 0) {
        return {
          paddingTop: `${menuRect.top}PX`,
          height: `${menuRect.top + menuRect.height + 8}PX`,
          alignItems: 'center',
        };
      }
      const winInfo = (Taro as any).getWindowInfo?.();
      const sb = Number(winInfo?.statusBarHeight) || 44;
      return { paddingTop: `${sb + 6}PX` };
    } catch {
      return { paddingTop: '48PX' };
    }
  }, []);

  const handleTabSwitch = (key: TabKey) => {
    setActiveTab(key);
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  };

  return (
    <View className='app-shell'>
      {!IS_WEAPP && (
        <View className='preview-toolbar'>
          <View className='preview-brand'>
            <View className='dot-live' />
            <Text>OAKTREE CLUB // BENTO NEO-CRAFT</Text>
          </View>
          <Text className='preview-hint'>橡树俱乐部 · 买股票就是买公司</Text>
        </View>
      )}

      <View className='device-stage'>
        <View className='phone-frame'>
          {/* 极简顶部栏（真机自动与微信胶囊对齐） */}
          <View className='oak-navbar' style={weappNavStyle}>
            <View className='oak-nav-brand'>
              <Image className='oak-nav-mark' src={oaktreeEmblem} mode='aspectFit' />
              <Text className='oak-nav-title'>OAKTREE CLUB</Text>
            </View>
            {!IS_WEAPP && (
              <View className='wx-capsule'>
                <Text className='capsule-dots'>•••</Text>
                <View className='capsule-divider' />
                <View className='capsule-ring' />
              </View>
            )}
          </View>

          {/* 主滚动区 */}
          <View
            className='phone-scroll'
            // @ts-ignore H5 scroll ref
            ref={scrollRef}
          >
            {backendStatus !== 'online' && (
              <View className={`bento-status-strip ${backendStatus === 'offline' ? 'is-offline' : ''}`}>
                <Text className='bento-status-text'>
                  {backendStatus === 'connecting'
                    ? '正在同步控股账本...'
                    : '暂未连接后端服务'}
                </Text>
                {backendStatus === 'offline' && (
                  <View className='bento-status-retry' onClick={retryBootstrap}>
                    <Text>重试</Text>
                  </View>
                )}
              </View>
            )}
            {activeTab === 'ledger' && <HomeView />}
            {activeTab === 'warehouse' && <WarehouseView />}
            {activeTab === 'timeline' && <TimelineView />}
          </View>

          {/* 底部弹层 */}
          <FactorySheet />

          {/* 三段式深炭黑浮空 Dock */}
          <View className='bottom-dock'>
            {DOCK_TABS.map((t) => {
              const active = activeTab === t.key;
              return (
                <View
                  key={t.key}
                  className={`dock-btn ${active ? 'active' : ''}`}
                  onClick={() => handleTabSwitch(t.key)}
                >
                  <Text className='dock-btn-label'>{t.label}</Text>
                  {t.key === 'ledger' && unreadReplyCount > 0 && (
                    <View className={`dock-unread-dot ${active ? 'is-on-lime' : ''}`} />
                  )}
                </View>
              );
            })}
          </View>
        </View>
      </View>
    </View>
  );
}
