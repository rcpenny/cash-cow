import React from 'react';
import { View } from '@tarojs/components';

interface PuncherIconProps {
  size?: number;
  active?: boolean;
}

/**
 * 复古波普风「打孔机」动效图标（CASH COW 五色体系：波普红手柄 + 钴蓝底座 + 牛皮纸票根 + 掉落纸屑）
 * - H5：高清手绘描边 SVG + CSS 咔哒压合 & 纸屑弹出动效
 * - Weapp：纯 View/CSS 轻量等价动效，零主包负担
 */
export const PuncherIcon: React.FC<PuncherIconProps> = ({ size = 36, active = false }) => {
  if (process.env.TARO_ENV === 'weapp') {
    return (
      <View
        className={`puncher-icon-css ${active ? 'is-active' : ''}`}
        style={{ width: `${size}px`, height: `${size}px` }}
      >
        <View className='puncher-css-card' />
        <View className='puncher-css-lever' />
        <View className='puncher-css-base' />
        <View className='puncher-css-chad' />
      </View>
    );
  }

  return (
    <View
      className={`puncher-icon-wrap ${active ? 'is-active' : ''}`}
      style={{ width: `${size}px`, height: `${size}px` }}
    >
      <svg
        viewBox='4 7 40 36'
        width={size}
        height={size}
        fill='none'
        xmlns='http://www.w3.org/2000/svg'
        className='puncher-svg'
      >
        {/* 被送入打孔的复古牛皮纸卡 */}
        <g className='puncher-ticket'>
          <rect
            x='6'
            y='23'
            width='21'
            height='9'
            rx='2.5'
            fill='#F5E7C6'
            stroke='#18181B'
            strokeWidth='1.7'
          />
          <circle cx='12' cy='27.5' r='1.7' fill='#18181B' />
          <circle cx='18.5' cy='27.5' r='1.7' fill='#DC2E24' />
        </g>

        {/* 打孔机钴蓝金属底座 */}
        <path
          d='M18 30H40C41.1 30 42 30.9 42 32V35.5C42 36.6 41.1 37.5 40 37.5H19.5C17.8 37.5 16.5 36.2 16.5 34.5V31.5C16.5 30.7 17.2 30 18 30Z'
          fill='#1B4B84'
          stroke='#18181B'
          strokeWidth='1.8'
          strokeLinejoin='round'
        />
        {/* 底座高光 */}
        <line
          x1='21'
          y1='33.5'
          x2='37'
          y2='33.5'
          stroke='#FFFFFF'
          strokeOpacity='0.35'
          strokeWidth='1.5'
          strokeLinecap='round'
        />

        {/* 掉落的小圆纸屑（咔哒动效） */}
        <circle className='puncher-chad' cx='24' cy='39' r='2.1' fill='#DC2E24' stroke='#18181B' strokeWidth='1.1' />

        {/* 波普红上压柄（绕右侧转轴上下按压） */}
        <g className='puncher-lever'>
          {/* 金属冲头 */}
          <rect
            x='22.2'
            y='20.5'
            width='3.6'
            height='6.5'
            rx='1'
            fill='#E4E4E7'
            stroke='#18181B'
            strokeWidth='1.5'
          />
          {/* 波普红弧形手柄 */}
          <path
            d='M13.5 15.8C13.5 13.3 15.6 11.4 18.1 11.6L38.2 13.8C40.4 14 42 15.9 42 18.1V24.5C42 26.2 40.6 27.5 39 27.5H35.5C34.2 27.5 33 26.7 32.6 25.5L31.4 22H18.2C15.6 22 13.5 19.9 13.5 17.3V15.8Z'
            fill='#DC2E24'
            stroke='#18181B'
            strokeWidth='1.9'
            strokeLinejoin='round'
          />
          {/* 手柄白色高光弧 */}
          <path
            d='M17.5 15.2H31.5'
            stroke='#FFFFFF'
            strokeOpacity='0.55'
            strokeWidth='1.7'
            strokeLinecap='round'
          />
          {/* 铆钉转轴 */}
          <circle cx='37.5' cy='22.5' r='2.1' fill='#F6F3EC' stroke='#18181B' strokeWidth='1.5' />
        </g>

        {/* 咔哒星光闪烁 */}
        <path
          className='puncher-spark'
          d='M10 10L11.2 12.6L13.8 13.8L11.2 15L10 17.6L8.8 15L6.2 13.8L8.8 12.6L10 10Z'
          fill='#E09F1F'
        />
      </svg>
    </View>
  );
};
