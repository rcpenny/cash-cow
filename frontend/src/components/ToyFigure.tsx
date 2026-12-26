import React from 'react';
import { View, Image } from '@tarojs/components';
import { getSceneMeta } from '@/domain/catalog';
import type { CompanyId } from '@/domain/types';

import moutaiToy from '@/assets/toys/moutai-toy.png';
import wuliangyeToy from '@/assets/toys/wuliangye-toy.png';
import cmbToy from '@/assets/toys/cmb-toy.png';
import mideaToy from '@/assets/toys/midea-toy.png';
import cypcToy from '@/assets/toys/cypc-toy.png';
import tencentToy from '@/assets/toys/tencent-toy.png';
import yiliToy from '@/assets/toys/yili-toy.png';

const TOY_IMAGES: Partial<Record<CompanyId, string>> = {
  moutai: moutaiToy,
  wuliangye: wuliangyeToy,
  cmb: cmbToy,
  midea: mideaToy,
  cypc: cypcToy,
  tencent: tencentToy,
  yili: yiliToy,
};

function renderFxSvg(id: CompanyId): React.ReactNode {
  if (id === 'moutai') {
    return (
      <svg className='toy-fx-overlay' viewBox='0 0 120 110' fill='none' aria-hidden='true'>
        <g className='fx-steam-a'>
          <path d='M40 52 C36 44, 44 38, 39 29' stroke='#F59E0B' strokeWidth='2.2' strokeLinecap='round' opacity='0.7' />
        </g>
        <g className='fx-steam-b'>
          <path d='M47 48 C44 41, 51 36, 47 28' stroke='#DC2E24' strokeWidth='1.8' strokeLinecap='round' opacity='0.5' />
        </g>
      </svg>
    );
  }
  if (id === 'wuliangye') {
    return (
      <svg className='toy-fx-overlay' viewBox='0 0 120 110' fill='none' aria-hidden='true'>
        <g className='toy-sparkle'>
          <path d='M22 36 L24 41 L29 43 L24 45 L22 50 L20 45 L15 43 L20 41 Z' fill='#F59E0B' />
        </g>
        <g className='toy-sparkle' style={{ animationDelay: '-1.2s' }}>
          <path d='M98 30 L99.6 34 L103.5 35.6 L99.6 37.2 L98 41 L96.4 37.2 L92.5 35.6 L96.4 34 Z' fill='#EF4444' />
        </g>
      </svg>
    );
  }
  if (id === 'cmb') {
    return (
      <svg className='toy-fx-overlay' viewBox='0 0 120 110' fill='none' aria-hidden='true'>
        <g className='toy-sparkle' style={{ animationDelay: '-0.5s' }}>
          <path d='M20 26 L22 31 L27 33 L22 35 L20 40 L18 35 L13 33 L18 31 Z' fill='#FBBF24' />
        </g>
        <g className='toy-sparkle' style={{ animationDelay: '-1.6s' }}>
          <path d='M100 22 L101.6 25.6 L105 27 L101.6 28.4 L100 32 L98.4 28.4 L95 27 L98.4 25.6 Z' fill='#F59E0B' />
        </g>
      </svg>
    );
  }
  if (id === 'cypc' || id === 'tencent') {
    return (
      <svg className='toy-fx-overlay' viewBox='0 0 120 110' fill='none' aria-hidden='true'>
        <g className='toy-sparkle' style={{ animationDelay: '-0.3s' }}>
          <path d='M22 36 L24 41 L29 43 L24 45 L22 50 L20 45 L15 43 L20 41 Z' fill='#38BDF8' />
        </g>
        <g className='toy-sparkle' style={{ animationDelay: '-1.4s' }}>
          <path d='M98 32 L100 36 L104 38 L100 40 L98 44 L96 40 L92 38 L96 36 Z' fill='#2DD4BF' />
        </g>
      </svg>
    );
  }
  if (id === 'yili') {
    return (
      <svg className='toy-fx-overlay' viewBox='0 0 120 110' fill='none' aria-hidden='true'>
        <g className='toy-sparkle' style={{ animationDelay: '-0.4s' }}>
          <path d='M21 36 L23 41 L28 43 L23 45 L21 50 L19 45 L14 43 L19 41 Z' fill='#43A047' />
        </g>
        <g className='toy-sparkle' style={{ animationDelay: '-1.3s' }}>
          <path d='M99 30 L100.6 33.6 L104 35 L100.6 36.4 L99 40 L97.4 36.4 L94 35 L97.4 33.6 Z' fill='#86EFAC' />
        </g>
      </svg>
    );
  }
  return (
    <svg className='toy-fx-overlay' viewBox='0 0 120 110' fill='none' aria-hidden='true'>
      <g className='fx-wind-a'>
        <path d='M36 62 Q22 58 10 63' stroke='#38BDF8' strokeWidth='2.2' strokeLinecap='round' opacity='0.8' />
      </g>
      <g className='fx-wind-b'>
        <path d='M34 72 Q20 69 8 74' stroke='#60A5FA' strokeWidth='1.8' strokeLinecap='round' opacity='0.65' />
      </g>
    </svg>
  );
}

interface ToyFigureProps {
  id: CompanyId;
  showFx?: boolean;
}

export const ToyFigure: React.FC<ToyFigureProps> = ({ id, showFx = true }) => {
  const src = TOY_IMAGES[id];
  const meta = getSceneMeta(id);

  if (src) {
    return (
      <View className={`toy-figure-wrap toy-wrap-${id}`}>
        {showFx && <View className='toy-ground-shadow' />}
        <Image
          className={`toy-photo toy-photo-${id}`}
          src={src}
          mode='aspectFit'
          // @ts-ignore H5 img alt & draggable
          alt={meta.toyName}
          draggable={false}
        />
        {showFx && renderFxSvg(id)}
      </View>
    );
  }

  // 中国神华：3D 潮玩渐变质感 SVG（待 3D PNG 补全后无缝替换）
  return (
    <View className='toy-figure-wrap toy-wrap-shenhua'>
      {showFx && <View className='toy-ground-shadow' />}
      <svg className='toy-svg toy-photo toy-photo-shenhua' viewBox='0 0 160 156' fill='none'>
        <defs>
          <radialGradient id='shFace' cx='40%' cy='32%' r='65%'>
            <stop offset='0%' stopColor='#FFF7ED' />
            <stop offset='65%' stopColor='#FED7AA' />
            <stop offset='100%' stopColor='#FDBA74' />
          </radialGradient>
          <radialGradient id='shHat' cx='35%' cy='28%' r='68%'>
            <stop offset='0%' stopColor='#FDBA74' />
            <stop offset='55%' stopColor='#EA580C' />
            <stop offset='100%' stopColor='#9A3412' />
          </radialGradient>
          <radialGradient id='shLamp' cx='40%' cy='40%' r='60%'>
            <stop offset='0%' stopColor='#FEF9C3' />
            <stop offset='65%' stopColor='#FACC15' />
            <stop offset='100%' stopColor='#D97706' />
          </radialGradient>
        </defs>
        <ellipse cx='64' cy='136' rx='12' ry='7.5' fill='#1E293B' stroke='#18181B' strokeWidth='2.6' />
        <ellipse cx='96' cy='136' rx='12' ry='7.5' fill='#1E293B' stroke='#18181B' strokeWidth='2.6' />
        <rect x='48' y='90' width='64' height='46' rx='22' fill='#334155' stroke='#18181B' strokeWidth='2.8' />
        <rect x='54' y='108' width='52' height='6' rx='3' fill='#F59E0B' />
        <ellipse cx='45' cy='108' rx='9' ry='12' transform='rotate(20 45 108)' fill='#475569' stroke='#18181B' strokeWidth='2.6' />
        <ellipse cx='115' cy='108' rx='9' ry='12' transform='rotate(-20 115 108)' fill='#475569' stroke='#18181B' strokeWidth='2.6' />
        <ellipse cx='80' cy='76' rx='40' ry='34' fill='url(#shFace)' stroke='#18181B' strokeWidth='2.8' />
        <path d='M40 64 C42 26, 118 26, 120 64 Z' fill='url(#shHat)' stroke='#18181B' strokeWidth='2.8' />
        <rect x='34' y='59' width='92' height='10' rx='5' fill='#EA580C' stroke='#18181B' strokeWidth='2.4' />
        <circle cx='80' cy='46' r='10' fill='url(#shLamp)' stroke='#18181B' strokeWidth='2.4' />
        <circle cx='65' cy='80' r='5.6' fill='#18181B' />
        <circle cx='63.2' cy='78' r='2' fill='#FFFFFF' />
        <circle cx='95' cy='80' r='5.6' fill='#18181B' />
        <circle cx='93.2' cy='78' r='2' fill='#FFFFFF' />
        <ellipse cx='54' cy='89' rx='5.2' ry='3' fill='#FDA4AF' opacity='0.75' />
        <ellipse cx='106' cy='89' rx='5.2' ry='3' fill='#FDA4AF' opacity='0.75' />
        <path d='M74 90 Q80 95 86 90' stroke='#18181B' strokeWidth='2.2' strokeLinecap='round' />
        <polygon points='80,104 94,116 88,130 72,130 66,116' fill='#F59E0B' stroke='#18181B' strokeWidth='2.4' />
      </svg>
    </View>
  );
};
