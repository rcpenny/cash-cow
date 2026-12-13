import React, { useEffect, useRef, useState } from 'react';
import { View } from '@tarojs/components';
import { useGroupStore } from '@/store/GroupContext';
import { triggerHaptic } from '@/platform/haptic';

export const PunchMachineLogo: React.FC = () => {
  const { punchHistory } = useGroupStore();
  const [burstKey, setBurstKey] = useState<number>(0);
  const [isBursting, setIsBursting] = useState<boolean>(false);
  const prevLenRef = useRef<number>(punchHistory.length);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerBurst = (withHaptic = false) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setBurstKey((k) => k + 1);
    setIsBursting(true);
    if (withHaptic) triggerHaptic('medium');
    timerRef.current = setTimeout(() => {
      setIsBursting(false);
    }, 560);
  };

  useEffect(() => {
    if (punchHistory.length > prevLenRef.current) {
      triggerBurst(false);
    }
    prevLenRef.current = punchHistory.length;
  }, [punchHistory.length]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <View
      className={`punch-machine-brand ${isBursting ? 'is-bursting' : ''}`}
      onClick={() => triggerBurst(true)}
    >
      <View className='punch-machine-icon' key={burstKey}>
        <svg
          className='punch-machine-svg'
          viewBox='0 0 64 48'
          fill='none'
          aria-hidden='true'
        >
          <defs>
            <linearGradient id='pmBaseGrad' x1='0' y1='0' x2='0' y2='1'>
              <stop offset='0%' stopColor='#255C9E' />
              <stop offset='100%' stopColor='#163D6E' />
            </linearGradient>
            <linearGradient id='pmLeverGrad' x1='0' y1='0' x2='0' y2='1'>
              <stop offset='0%' stopColor='#EA3E34' />
              <stop offset='100%' stopColor='#C6241B' />
            </linearGradient>
          </defs>

          {/* 掉落的纸屑圆孔 */}
          <circle
            className='pm-chad pm-chad-main'
            cx='42'
            cy='37'
            r='2.8'
            fill='#DC2E24'
          />
          <circle
            className='pm-chad pm-chad-kraft'
            cx='38'
            cy='38'
            r='2'
            fill='#E6DEC8'
            stroke='#18181B'
            strokeWidth='0.8'
          />

          {/* 撞击微光 */}
          <g className='pm-sparks'>
            <path d='M51 22 L55.5 19.5' stroke='#DC2E24' strokeWidth='1.6' strokeLinecap='round' />
            <path d='M52 28 L56.5 28.8' stroke='#1B4B84' strokeWidth='1.6' strokeLinecap='round' />
            <path d='M48 16 L50.5 12.5' stroke='#E09F1F' strokeWidth='1.5' strokeLinecap='round' />
          </g>

          {/* 夹在打孔槽中的卡条 */}
          <rect
            x='30'
            y='25.5'
            width='27'
            height='6.5'
            rx='2'
            fill='#FFFDF8'
            stroke='rgba(24,24,27,0.35)'
            strokeWidth='1.2'
          />
          <circle cx='51' cy='28.8' r='1.6' fill='#18181B' opacity='0.75' />

          {/* 深海钴蓝精密底座 */}
          <path
            d='M8 31 H48 C50.2 31 52 32.6 52 34.8 V36.5 C52 38.4 50.4 39.8 48 39.8 H10 C8.2 39.8 7 38.5 7 36.6 V32.4 C7 31.6 7.5 31 8 31 Z'
            fill='url(#pmBaseGrad)'
            stroke='#18181B'
            strokeWidth='1.5'
            strokeLinejoin='round'
          />
          <rect
            x='10.5'
            y='22.5'
            width='11'
            height='10.5'
            rx='2.8'
            fill='url(#pmBaseGrad)'
            stroke='#18181B'
            strokeWidth='1.5'
          />

          {/* 可动上压杆 + 冲针 */}
          <g className='pm-lever'>
            <rect
              x='39.8'
              y='17.5'
              width='4.4'
              height='9.5'
              rx='1.4'
              fill='#E4E4E7'
              stroke='#18181B'
              strokeWidth='1.3'
            />
            <path
              d='M13.5 24 C14.5 14.5 23 9.8 36 10.6 L48.8 12 C51.4 12.4 53 14.2 52.5 16.4 C52 18.7 49.8 20.1 47 19.9 L24 20.2 C19.2 20.2 16.2 21.8 14.8 24.8 Z'
              fill='url(#pmLeverGrad)'
              stroke='#18181B'
              strokeWidth='1.5'
              strokeLinejoin='round'
            />
            <path
              d='M24 14 L44.5 15'
              stroke='rgba(255,255,255,0.48)'
              strokeWidth='1.6'
              strokeLinecap='round'
            />
          </g>

          {/* 精密铆钉 */}
          <circle
            cx='16'
            cy='27'
            r='2.9'
            fill='#F6F3EC'
            stroke='#18181B'
            strokeWidth='1.4'
          />
        </svg>
      </View>
    </View>
  );
};
