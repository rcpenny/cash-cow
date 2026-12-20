import React from 'react';
import { View, Text } from '@tarojs/components';

export const TimelineView: React.FC = () => {
  return (
    <View className='view active'>
      <View className='hq-group-header' style={{ marginTop: '8px' }}>
        <View className='hq-group-kicker'>CORPORATE TIMELINE</View>
        <View className='hq-group-title'>集团经营动态</View>
      </View>
      <View className='hq-sheet-tint' style={{ marginTop: '14px', textAlign: 'center', padding: '32px 20px' }}>
        <View style={{ fontSize: '14px', fontWeight: 700, color: 'var(--ink)', marginBottom: '6px' }}>
          动态时间线建设中
        </View>
        <Text style={{ fontSize: '12.5px', color: 'var(--ink-secondary)', lineHeight: 1.6 }}>
          接入真实公告事件源后，将按你的持仓展示分红派息、回购注销与经营大事件
        </Text>
      </View>
    </View>
  );
};
