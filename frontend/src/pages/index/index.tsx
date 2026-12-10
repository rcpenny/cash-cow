import React, { useRef } from 'react';
import { View, Text, Image } from '@tarojs/components';
import { useGroupStore } from '@/store/GroupContext';
import type { TabKey } from '@/domain/types';
import { HomeView } from '@/views/HomeView';
import { TimelineView } from '@/views/TimelineView';
import { AtlasView } from '@/views/AtlasView';
import { HqView } from '@/views/HqView';
import { FactorySheet } from '@/components/FactorySheet';
import { UnboxModal } from '@/components/UnboxModal';
import wordmarkPng from '@/assets/cash-cow-wordmark.png';

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: 'home', label: '实业' },
  { key: 'treasury', label: '动态' },
  { key: 'atlas', label: '版图' },
  { key: 'hq', label: '总部' },
];

const TabIcon: React.FC<{ tab: TabKey }> = ({ tab }) => {
  if (tab === 'home') {
    return (
      <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.8'>
        <path d='M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1v-9.5z' />
      </svg>
    );
  }
  if (tab === 'treasury') {
    return (
      <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.8'>
        <path d='M4 6h16M4 12h10M4 18h14' />
        <circle cx='18' cy='12' r='2.2' fill='currentColor' />
      </svg>
    );
  }
  if (tab === 'atlas') {
    return (
      <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.8'>
        <path d='M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 1 1 13 0c0 5.4-6.5 11-6.5 11z' />
        <circle cx='12' cy='10' r='2.3' />
      </svg>
    );
  }
  return (
    <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.8'>
      <path d='M4 21V7l8-4 8 4v14' />
      <path d='M9 21v-5h6v5M9 10h.01M15 10h.01M9 13h.01M15 13h.01' />
    </svg>
  );
};

export default function IndexPage() {
  const { activeTab, setActiveTab } = useGroupStore();
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const handleTabSwitch = (key: TabKey) => {
    setActiveTab(key);
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  };

  return (
    <View className='app-shell'>
      {/* 桌面端外框控制条（H5 桌面预览展示，手机端自动隐藏） */}
      <View className='preview-toolbar'>
        <View className='preview-brand'>
          <View className='dot-live' />
          <Text>CASH COW · Taro + React + TypeScript 双端工程</Text>
        </View>
        <Text className='preview-hint'>轻戳公仔听它汇报 · 拖动展格排序 · 支持本地持久化</Text>
      </View>

      <View className='device-stage'>
        <View className='phone-frame'>
          {/* 顶部微信小程序风格导航栏 */}
          <View className='wx-navbar'>
            <View className='wx-title-group'>
              <Image className='wx-wordmark' src={wordmarkPng} mode='heightFix' />
            </View>
            <View className='wx-capsule'>
              <Text className='capsule-dots'>•••</Text>
              <View className='capsule-divider' />
              <View className='capsule-ring' />
            </View>
          </View>

          {/* 主滚动区 */}
          <View
            className='phone-scroll'
            // @ts-ignore H5 scroll ref
            ref={scrollRef}
          >
            {activeTab === 'home' && <HomeView />}
            {activeTab === 'treasury' && <TimelineView />}
            {activeTab === 'atlas' && <AtlasView />}
            {activeTab === 'hq' && <HqView />}
          </View>

          {/* 底部弹窗 Sheet 与入柜拆盲盒弹层 */}
          <FactorySheet />
          <UnboxModal />

          {/* 底部 4-Tab 毛玻璃导航栏 */}
          <View className='tabbar'>
            {TABS.map((t) => (
              <View
                key={t.key}
                className={`tab-item ${activeTab === t.key ? 'active' : ''}`}
                onClick={() => handleTabSwitch(t.key)}
              >
                <TabIcon tab={t.key} />
                <Text>{t.label}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}
