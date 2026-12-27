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
import oaktreeEmblem from '@/assets/oaktree-club-emblem.png';

const IS_WEAPP = process.env.TARO_ENV === 'weapp';

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: 'home', label: '藏品' },
  { key: 'treasury', label: '电报' },
  { key: 'hq', label: '总部' },
];

function getTabIconUri(tab: TabKey, active: boolean): string {
  const stroke = active ? '#161a1c' : '#7c776d';
  const sw = active ? '1.65' : '1.45';

  let body = '';
  if (tab === 'home') {
    // 藏品：橡果种子（每一家收藏的好公司都是一颗种下的橡果）
    const capFill = active ? '#e2bc6b' : 'none';
    const nutFill = active ? '#a4472c' : 'none';
    const leafFill = active ? '#286c43' : 'none';
    body = `
      <path d="M12 3.2 C12.4 4.2 12.2 5.2 12 6" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round"/>
      <path d="M12.4 5.2 C15.2 3.4 18.2 4.2 19 6.4 C16.8 7.6 14.2 7.2 12.4 5.2 Z" fill="${leafFill}" stroke="${stroke}" stroke-width="1.35" stroke-linejoin="round"/>
      <path d="M6.2 9.8 C6.2 7.2 8.8 5.8 12 5.8 C15.2 5.8 17.8 7.2 17.8 9.8 C17.8 10.6 17.2 11 16.4 11 H7.6 C6.8 11 6.2 10.6 6.2 9.8 Z" fill="${capFill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>
      <path d="M8.6 6.8 L11 10.6 M12 6.1 L14.4 10.6 M15.4 6.8 L13 10.6 M9.6 10.6 L12 6.8" stroke="${stroke}" stroke-width="0.9" opacity="${active ? '0.65' : '0.5'}" stroke-linecap="round"/>
      <path d="M7.4 11 H16.6 V13.2 C16.6 16.9 14.5 19.6 12 20.8 C9.5 19.6 7.4 16.9 7.4 13.2 Z" fill="${nutFill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>
      ${active ? '<path d="M9.6 13.2 C9.6 15.2 10.4 16.8 11.4 17.8" stroke="#f6e7c8" stroke-width="1.25" stroke-linecap="round" opacity="0.75"/>' : ''}
    `;
  } else if (tab === 'treasury') {
    // 动态：橡叶电报（橡树生长的脉动与集团经营信号）
    const leafFill = active ? '#286c43' : 'none';
    body = `
      <path d="M5.4 19.2 C5.4 12.2 9.8 6.4 17.6 4.8 C17.4 12.4 13.4 17.8 6.8 18.6 Z" fill="${leafFill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>
      <path d="M5.4 19.2 C9.2 15.4 12.6 11.6 16.2 6.6" stroke="${active ? '#f6f3ec' : stroke}" stroke-width="1.35" stroke-linecap="round"/>
      <path d="M9.8 14.4 L13.4 13.8 M11.8 11.6 L14.8 10.8 M10.2 13.2 L9.8 9.8" stroke="${active ? '#f6f3ec' : stroke}" stroke-width="1.15" stroke-linecap="round"/>
      <path d="M18.6 13.2 A3.8 3.8 0 0 1 18.6 18.2" stroke="${stroke}" stroke-width="1.4" stroke-linecap="round" fill="none"/>
      <circle cx="16.4" cy="15.8" r="1.35" fill="${active ? '#d4382c' : stroke}"/>
    `;
  } else {
    // 总部：参天橡树（橡树俱乐部 · 扎根深土、枝繁叶茂）
    const crownFill = active ? '#1f5a38' : 'none';
    const trunkFill = active ? '#8d4c2a' : 'none';
    body = `
      <path d="M7.2 14.4 C4.6 14.2 3.4 12.2 4.2 10.1 C3.4 8.2 4.9 6 7.1 5.9 C8 3.8 10.5 2.8 12.6 3.5 C14.5 2.8 16.8 3.9 17.4 5.9 C19.5 6.2 20.6 8.2 19.8 10.1 C20.6 12.2 19.3 14.2 16.8 14.4 Z" fill="${crownFill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>
      <path d="M10.4 13.8 H13.6 L14.2 19.4 C15.2 19.9 16.2 20.2 17.2 20.4 H6.8 C7.8 20.2 8.8 19.9 9.8 19.4 Z" fill="${trunkFill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>
      <path d="M12 13.8 V9.2 M12 11.4 L9.4 9.6 M12 10.8 L14.6 9.2" stroke="${active ? '#e6dec8' : stroke}" stroke-width="1.25" stroke-linecap="round"/>
      <line x1="4.8" y1="20.6" x2="19.2" y2="20.6" stroke="${stroke}" stroke-width="1.3" stroke-linecap="round"/>
    `;
  }
  return svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">${body}</svg>`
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
            {backendStatus !== 'online' && (
              <View className={`backend-status-strip ${backendStatus === 'offline' ? 'is-offline' : ''}`}>
                <Text className='backend-status-text'>
                  {backendStatus === 'connecting'
                    ? '> SYNCING LEDGER...'
                    : '! 暂未连上后端服务，当前数据可能未同步'}
                </Text>
                {backendStatus === 'offline' && (
                  <View className='crt-cmd-btn' onClick={retryBootstrap}>
                    <Text>重试</Text>
                  </View>
                )}
              </View>
            )}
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
                <View className='tab-icon-wrap'>
                  <TabIcon tab={t.key} active={activeTab === t.key} />
                  {t.key === 'hq' && unreadReplyCount > 0 && <View className='tab-unread-dot' />}
                </View>
                <Text>{t.label}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}
