import React from 'react';
import { View, Text } from '@tarojs/components';
import { MacTerminal } from '@/components/MacPrimitives';

export const TimelineView: React.FC = () => {
  return (
    <View className='view active'>
      <MacTerminal
        title='CASH COW · 集团经营动态'
        badge='STATUS // STANDBY'
        ventsCount={24}
        style={{ marginTop: '8px' }}
      >
        <View className='retro-crt-body' style={{ padding: '26px 8px 22px' }}>
          <View
            style={{
              fontSize: '15px',
              fontWeight: 700,
              color: '#161a1c',
              marginBottom: '8px',
            }}
          >
            集团经营动态 · 信号待接入
          </View>
          <View
            style={{
              fontSize: '13px',
              lineHeight: 1.7,
              color: '#2c3235',
              fontWeight: 500,
            }}
          >
            接入公开公告事件源后，将按你的持仓实时播报分红派息、回购注销与经营大事件。
            <View className='mac-cursor' />
          </View>
        </View>

        <View className='retro-crt-foot'>
          <Text>CRON · SCRAPE_COMPANY_EVENTS</Text>
          <Text>READY</Text>
        </View>
      </MacTerminal>
    </View>
  );
};
