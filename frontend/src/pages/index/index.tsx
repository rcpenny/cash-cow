import React, { useMemo, useRef } from 'react';
import Taro from '@tarojs/taro';
import { View, Text, Image } from '@tarojs/components';
import { useGroupStore } from '@/store/GroupContext';
import type { TabKey } from '@/domain/types';
import { HomeView } from '@/views/HomeView';
import { TimelineView } from '@/views/TimelineView';
import { HqView } from '@/views/HqView';
import { FactorySheet } from '@/components/FactorySheet';
import { UnboxModal } from '@/components/UnboxModal';
import { svgToDataUri } from '@/platform/svgDataUri';
import oaktreeEmblem from '@/assets/oaktree-club-emblem.jpg';

const IS_WEAPP = process.env.TARO_ENV === 'weapp';

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: 'home', label: '藏品' },
  { key: 'treasury', label: '动态' },
  { key: 'hq', label: '总部' },
];

function getTabIconUri(tab: TabKey, active: boolean): string {
  const stroke = active ? '#161a1c' : '#857f74';
  let body = '';
  if (tab === 'home') {
    body = `<path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1v-9.5z"/>`;
  } else if (tab === 'treasury') {
    body = `<path d="M4 6h16M4 12h10M4 18h14"/><circle cx="18" cy="12" r="2.2" fill="${stroke}"/>`;
  } else {
    body = `<path d="M4 21V7l8-4 8 4v14"/><path d="M9 21v-5h6v5M9 10h.01M15 10h.01M9 13h.01M15 13h.01"/>`;
  }
  return svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`
  );
}

const TabIcon: React.FC<{ tab: TabKey; active: boolean }> = ({ tab, active }) => (
  <Image
    className='tab-icon-img'
    src={getTabIconUri(tab, active)}
    mode='scaleToFill'
  />
);

export default function IndexPage() {
  const { activeTab, setActiveTab } = useGroupStore();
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
      {/* 桌面端外框控制条（H5 桌面预览展示，手机端自动隐藏） */}
      {!IS_WEAPP && (
        <View className='preview-toolbar'>
          <View className='preview-brand'>
            <View className='dot-live' />
            <Text>OAKTREE CLUB // PERSONAL HOLDING WORKSTATION</Text>
          </View>
          <Text className='preview-hint'>SYS 1984 · 橡树俱乐部 · 拖动展格排序</Text>
        </View>
      )}

      <View className='device-stage'>
        <View className='phone-frame'>
          {/* 顶部微信小程序风格导航栏（真机自动与微信原生胶囊垂直居中对齐） */}
          <View
            className='wx-navbar'
            style={weappNavStyle}
          >
            <View className='wx-title-group wx-oaktree-lockup'>
              <Image className='wx-oaktree-mark' src={oaktreeEmblem} mode='scaleToFill' />
              <Text className='wx-oaktree-wordmark'>OAKTREE CLUB</Text>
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
            className={`phone-scroll ${activeTab === 'treasury' ? 'is-locked-viewport' : ''}`}
            // @ts-ignore H5 scroll ref
            ref={scrollRef}
          >
            {activeTab === 'home' && <HomeView />}
            {activeTab === 'treasury' && <TimelineView />}
            {activeTab === 'hq' && <HqView />}
          </View>

          {/* 底部弹窗 Sheet 与入柜拆盲盒弹层 */}
          <FactorySheet />
          <UnboxModal />

          {/* 底部 3-Tab 导航栏 */}
          <View className='tabbar'>
            {TABS.map((t) => (
              <View
                key={t.key}
                className={`tab-item ${activeTab === t.key ? 'active' : ''}`}
                onClick={() => handleTabSwitch(t.key)}
              >
                <TabIcon tab={t.key} active={activeTab === t.key} />
                <Text>{t.label}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}
