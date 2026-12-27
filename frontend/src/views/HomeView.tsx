import React from 'react';
import { View, Text } from '@tarojs/components';
import { useGroupStore } from '@/store/GroupContext';
import { CabinetGrid } from '@/components/CabinetGrid';
import { PunchCardBanner } from '@/components/PunchCardBanner';

export const HomeView: React.FC = () => {
  const { list } = useGroupStore();

  return (
    <View className='view active'>
      {/* 20 孔投资打孔卡 */}
      <PunchCardBanner />

      {/* 藏品标题栏 */}
      <View className='asset-rack-bar'>
        <Text className='asset-rack-kicker'>
          ASSET RACK // {String(list.length).padStart(2, '0')} A-SHARES
        </Text>
      </View>

      <CabinetGrid />
    </View>
  );
};
