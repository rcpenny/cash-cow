import React from 'react';
import { View, Image } from '@tarojs/components';
import { useGroupStore } from '@/store/GroupContext';
import { HomeView } from '@/views/HomeView';
import { PunchComposerModal } from '@/components/PunchComposerModal';
import { HoleDetailModal } from '@/components/HoleDetailModal';
import { UnboxModal } from '@/components/UnboxModal';
import { RemoveConfirmModal } from '@/components/RemoveConfirmModal';
import { PunchPackModal } from '@/components/PunchPackModal';
import wordmarkPng from '@/assets/cash-cow-wordmark.png';

export default function IndexPage() {
  const { resetToEmpty } = useGroupStore();

  return (
    <View className='app-shell'>
      <View className='device-stage'>
        <View className='phone-frame'>
          <View className='wx-navbar'>
            <View className='wx-title-group'>
              <Image className='wx-wordmark' src={wordmarkPng} mode='heightFix' />
            </View>
            <View
              className='navbar-reset-pill'
              onClick={() => void resetToEmpty()}
            >
              重置
            </View>
          </View>

          <View className='phone-scroll single-screen-scroll'>
            <HomeView />
          </View>

          <PunchComposerModal />
          <HoleDetailModal />
          <UnboxModal />
          <RemoveConfirmModal />
          <PunchPackModal />
        </View>
      </View>
    </View>
  );
}
