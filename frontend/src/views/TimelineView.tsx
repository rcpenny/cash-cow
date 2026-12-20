import React from 'react';
import { View, Text } from '@tarojs/components';

export const TimelineView: React.FC = () => {
  return (
    <View className='view active'>
      <View className='mac-crt-shell' style={{ marginTop: '8px' }}>
        <View className='mac-crt-recess'>
          <View className='mac-crt-glass'>
            <View className='mac-crt-scanlines' />
            <View className='mac-crt-head'>
              <Text className='mac-crt-kicker'>CASH COW · 集团经营动态</Text>
              <Text className='mac-crt-pill'>STATUS // STANDBY</Text>
            </View>
            <View className='mac-double-rule' />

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
          </View>
        </View>

        <View className='mac-crt-chin'>
          <View className='mac-badge-frame'>
            <View className='mac-badge-well'>
              <View className='mac-brand-stripes' />
            </View>
            <View className='mac-led-dot' />
          </View>
          <View className='mac-drives'>
            <View className='mac-floppy-slot'>
              <View className='mac-floppy-slit'>
                <View className='mac-floppy-notch' />
              </View>
            </View>
            <View className='mac-eject-key' />
          </View>
        </View>
        <View className='mac-vents'>
          {Array.from({ length: 24 }).map((_, i) => (
            <View className='mac-vent' key={i} />
          ))}
        </View>
      </View>
    </View>
  );
};
