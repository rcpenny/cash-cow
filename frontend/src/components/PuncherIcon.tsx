import React from 'react';
import { View } from '@tarojs/components';

interface PuncherIconProps {
  size?: number;
  active?: boolean;
}

/**
 * 1984 Classic Mac / Dieter Rams 精密工业风「切角打孔卡」徽标
 * - 零卡通粗黑描边，统一 1.5px 等粗墨黑线稿 + 暖米纸底 + 单点工业红指示孔
 */
export const PuncherIcon: React.FC<PuncherIconProps> = ({ size = 32, active = false }) => {
  if (process.env.TARO_ENV === 'weapp') {
    return (
      <View
        className={`puncher-icon-css ${active ? 'is-active' : ''}`}
        style={{ width: `${size}px`, height: `${size}px` }}
      >
        <View className='puncher-css-card' />
      </View>
    );
  }

  return (
    <View
      className={`puncher-icon-wrap ${active ? 'is-active' : ''}`}
      style={{ width: `${size}px`, height: `${size}px` }}
    >
      <svg
        viewBox='0 0 32 32'
        width={size}
        height={size}
        fill='none'
        xmlns='http://www.w3.org/2000/svg'
        className='puncher-svg'
      >
        {/* 右上角 45° 切角 Hollerith 打孔硬纸卡 */}
        <path
          d='M4.5 7.5C4.5 6.4 5.4 5.5 6.5 5.5H21.8L27.5 11.2V24.5C27.5 25.6 26.6 26.5 25.5 26.5H6.5C5.4 26.5 4.5 25.6 4.5 24.5V7.5Z'
          fill={active ? '#ECE6D8' : '#F3EFE4'}
          stroke='#1D2123'
          strokeWidth='1.5'
          strokeLinejoin='round'
        />
        {/* 顶部双细刻线 */}
        <line x1='8' y1='10.5' x2='19.5' y2='10.5' stroke='#1D2123' strokeWidth='1.2' strokeLinecap='round' />
        {/* 2×4 精密矩形穿孔点阵（已打孔 = 实墨黑，当前焦点 = 工业红单点，未打孔 = 淡刻槽） */}
        <rect x='8' y='14.5' width='2.6' height='4' rx='0.6' fill='#1D2123' />
        <rect x='12.8' y='14.5' width='2.6' height='4' rx='0.6' fill='#1D2123' />
        <rect x='17.6' y='14.5' width='2.6' height='4' rx='0.6' fill='#D4382C' />
        <rect x='22.4' y='14.5' width='2.2' height='4' rx='0.6' fill='rgba(29, 33, 35, 0.2)' />

        <rect x='8' y='20.5' width='2.6' height='2.6' rx='0.6' fill='#1D2123' />
        <rect x='12.8' y='20.5' width='2.6' height='2.6' rx='0.6' fill='rgba(29, 33, 35, 0.2)' />
        <rect x='17.6' y='20.5' width='2.6' height='2.6' rx='0.6' fill='rgba(29, 33, 35, 0.2)' />
        <rect x='22.4' y='20.5' width='2.2' height='2.6' rx='0.6' fill='rgba(29, 33, 35, 0.14)' />
      </svg>
    </View>
  );
};
