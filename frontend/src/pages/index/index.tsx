import React, { useMemo, useRef } from 'react';
import Taro from '@tarojs/taro';
import { View, Text, Image } from '@tarojs/components';
import { useGroupStore } from '@/store/GroupContext';
import { HomeView } from '@/views/HomeView';
import { ReportView } from '@/views/ReportView';
import { TimelineView } from '@/views/TimelineView';
import { FactorySheet } from '@/components/FactorySheet';
import type { TabKey } from '@/domain/types';
import oaktreeEmblem from '@/assets/oaktree-club-emblem.png';

const IS_WEAPP = process.env.TARO_ENV === 'weapp';

const DOCK_TABS: Array<{ key: TabKey; label: string }> = [
  { key: 'ledger', label: '藏品' },
  { key: 'report', label: '总部' },
  { key: 'timeline', label: '电报' },
];

export default function IndexPage() {
  const {
    activeTab,
    setActiveTab,
    backendStatus,
    retryBootstrap,
    justStamped,
    clearJustStamped,
  } = useGroupStore();
  const scrollContainerRef = useRef<any>(null);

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
    if (key === activeTab) return;
    setActiveTab(key);
    if (IS_WEAPP) {
      Taro.pageScrollTo?.({ scrollTop: 0, duration: 0 });
    } else if (scrollContainerRef.current && typeof scrollContainerRef.current.scrollTop === 'number') {
      scrollContainerRef.current.scrollTop = 0;
    }
  };

  return (
    <View className='app-shell'>
      {!IS_WEAPP && (
        <View className='preview-toolbar'>
          <View className='preview-brand'>
            <View className='dot-live' />
            <Text>橡树俱乐部</Text>
          </View>
          <Text className='preview-hint'>买股票就是买公司</Text>
        </View>
      )}

      <View className='device-stage'>
        <View className='phone-frame'>
          {/* 极简顶部栏（真机自动与微信胶囊对齐） */}
          <View className='oak-navbar' style={weappNavStyle}>
            <View className='oak-nav-brand'>
              <Image className='oak-nav-mark' src={oaktreeEmblem} mode='aspectFit' />
              <Text className='oak-nav-title'>橡树俱乐部</Text>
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
          <View className='phone-scroll' ref={scrollContainerRef}>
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
            {activeTab === 'report' && <ReportView />}
            {activeTab === 'timeline' && <TimelineView />}
          </View>

          {/* 极简 3 Tab 油墨黑浮空 Dock（外层渐变遮罩防止底部文字漏到 Home Bar 下方） */}
          <View className='bottom-dock-wrap'>
            <View className='bottom-dock'>
              {DOCK_TABS.map((t) => {
                const isActive = activeTab === t.key;
                return (
                  <View
                    key={t.key}
                    className={`dock-btn ${isActive ? 'active' : ''}`}
                    onClick={() => handleTabSwitch(t.key)}
                  >
                    <Text className='dock-btn-label'>{t.label}</Text>
                  </View>
                );
              })}
            </View>
          </View>

          {/* 底部弹层（20孔硬卡 / 严选名录 / 单公司档案 / 关于与回信） */}
          <FactorySheet />

          {/* 落孔盖章视觉印记（替代震动） */}
          {justStamped && (
            <View className='oak-stamp-overlay' onClick={clearJustStamped}>
              <View className='oak-stamp-seal'>
                <View className='oak-stamp-inner'>
                  <Text className='oak-stamp-top'>
                    {justStamped.isBuyback ? '归位入册' : `第 ${String(justStamped.holeNumber).padStart(2, '0')} 孔`}
                  </Text>
                  <Text className='oak-stamp-name'>{justStamped.companyName}</Text>
                  <Text className='oak-stamp-date'>{justStamped.date}</Text>
                </View>
              </View>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}
