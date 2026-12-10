import React from 'react';
import { View, Text } from '@tarojs/components';
import { ALL_CATALOG_IDS, COMPANIES } from '@/domain/catalog';
import type { CompanyId } from '@/domain/types';
import { ToyFigure } from './ToyFigure';

interface ChinaAtlasMapProps {
  ownedIds: CompanyId[];
  onOpenCompany: (id: CompanyId) => void;
  onOpenCatalog: () => void;
}

export const ChinaAtlasMap: React.FC<ChinaAtlasMapProps> = ({
  ownedIds,
  onOpenCompany,
  onOpenCatalog,
}) => {
  const ownedSet = new Set(ownedIds);
  const ownedCoords = ownedIds.map((id) => COMPANIES[id].atlas);

  return (
    <View className='atlas-map-stage'>
      <svg
        className='atlas-map-svg'
        viewBox='0 0 360 300'
        fill='none'
        aria-label='中国实业资产地图'
      >
        <defs>
          <linearGradient id='atlasSea' x1='0' y1='0' x2='0' y2='1'>
            <stop offset='0%' stopColor='#EAF3FA' />
            <stop offset='100%' stopColor='#DCEAF6' />
          </linearGradient>
          <linearGradient id='atlasLand' x1='0' y1='0' x2='1' y2='1'>
            <stop offset='0%' stopColor='#FDF8EB' />
            <stop offset='55%' stopColor='#F6EBD3' />
            <stop offset='100%' stopColor='#EEDFB9' />
          </linearGradient>
          <pattern id='atlasGrid' width='24' height='24' patternUnits='userSpaceOnUse'>
            <path d='M24 0 H0 V24' fill='none' stroke='#1B4B84' strokeWidth='0.5' opacity='0.09' />
          </pattern>
        </defs>

        <rect width='360' height='300' fill='url(#atlasSea)' />
        <rect width='360' height='300' fill='url(#atlasGrid)' />

        <g stroke='#1B4B84' strokeWidth='1.2' strokeLinecap='round' opacity='0.22'>
          <path d='M294 148 Q304 144 314 148 T334 148' />
          <path d='M306 184 Q316 180 326 184 T344 184' />
          <path d='M296 266 Q306 262 316 266 T336 266' />
          <path d='M28 264 Q38 260 48 264 T68 264' />
        </g>

        <g transform='translate(3, 4)' opacity='0.22'>
          <path
            d='M62 84 C74 72 94 74 114 82 C132 90 156 94 180 86 C204 78 228 60 248 42 C264 28 286 24 302 36 C318 48 328 66 322 86 C318 98 302 108 290 116 C282 122 280 132 288 142 C298 154 304 170 298 188 C292 204 282 220 272 234 C260 248 242 256 222 258 C206 260 192 254 182 248 C170 242 156 248 142 246 C126 244 112 232 96 224 C78 214 54 206 38 190 C22 174 20 150 28 130 C36 112 48 96 62 84 Z'
            fill='#1B4B84'
          />
        </g>

        <path
          d='M62 84 C74 72 94 74 114 82 C132 90 156 94 180 86 C204 78 228 60 248 42 C264 28 286 24 302 36 C318 48 328 66 322 86 C318 98 302 108 290 116 C282 122 280 132 288 142 C298 154 304 170 298 188 C292 204 282 220 272 234 C260 248 242 256 222 258 C206 260 192 254 182 248 C170 242 156 248 142 246 C126 244 112 232 96 224 C78 214 54 206 38 190 C22 174 20 150 28 130 C36 112 48 96 62 84 Z'
          fill='url(#atlasLand)'
          stroke='#18181B'
          strokeWidth='2.2'
          strokeLinejoin='round'
        />

        <path
          d='M294 218 C300 214 306 220 304 232 C302 242 296 246 292 242 C288 238 289 224 294 218 Z'
          fill='#F6EBD3'
          stroke='#18181B'
          strokeWidth='1.8'
        />
        <ellipse cx='218' cy='274' rx='10' ry='6.5' transform='rotate(-12 218 274)' fill='#F6EBD3' stroke='#18181B' strokeWidth='1.8' />

        <ellipse cx='268' cy='68' rx='28' ry='15' fill='#86EFAC' opacity='0.45' />
        <ellipse cx='174' cy='204' rx='24' ry='18' fill='#A7F3D0' opacity='0.38' />

        <g stroke='#B49A6E' strokeWidth='1.5' strokeLinecap='round' strokeLinejoin='round' opacity='0.65'>
          <path d='M68 158 L78 142 L88 158' />
          <path d='M84 162 L94 148 L104 162' />
          <path d='M116 172 L126 158 L136 172' />
        </g>

        <g stroke='#43A047' strokeWidth='1.4' strokeLinecap='round' opacity='0.65'>
          <path d='M244 74 Q246 66 248 74 M246 74 Q250 67 252 74' />
          <path d='M282 78 Q284 71 286 78 M284 78 Q288 72 290 78' />
        </g>

        <path d='M116 156 C142 152 162 126 188 122 C214 118 230 132 262 134' fill='none' stroke='#60A5FA' strokeWidth='2' strokeLinecap='round' opacity='0.6' />
        <path d='M104 184 C136 186 156 196 186 190 C216 184 244 176 284 174' fill='none' stroke='#38BDF8' strokeWidth='2.4' strokeLinecap='round' opacity='0.72' />

        {ownedCoords.slice(0, -1).map((a, idx) => {
          const b = ownedCoords[idx + 1];
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2 - 14;
          return (
            <path
              key={`${a.city}-${b.city}`}
              d={`M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}`}
              fill='none'
              stroke='#DC2E24'
              strokeWidth='1.6'
              strokeDasharray='4 4'
              opacity='0.45'
            />
          );
        })}

        <g transform='translate(38, 252)'>
          <circle cx='0' cy='0' r='16' fill='#FCFBF7' stroke='#18181B' strokeWidth='1.5' opacity='0.92' />
          <path d='M0 -11 L3.2 0 L0 11 L-3.2 0 Z' fill='#DC2E24' stroke='#18181B' strokeWidth='0.9' />
          <path d='M-11 0 L0 -3.2 L11 0 L0 3.2 Z' fill='#1B4B84' stroke='#18181B' strokeWidth='0.9' />
          <circle cx='0' cy='0' r='2.2' fill='#FCFBF7' stroke='#18181B' strokeWidth='1' />
          <text x='0' y='-19' textAnchor='middle' fontSize='8' fontWeight='700' fill='#1B4B84' fontFamily='Space Mono, monospace'>N</text>
        </g>

        <g transform='translate(14, 14)'>
          <rect x='0' y='0' width='128' height='24' rx='8' fill='#FCFBF7' stroke='#18181B' strokeWidth='1.4' />
          <circle cx='12' cy='12' r='4' fill='#DC2E24' />
          <text x='22' y='15.5' fontSize='9.5' fontWeight='700' fill='#18181B' fontFamily='Fredoka, PingFang SC, sans-serif'>
            已点亮实业据点 ({ownedSet.size})
          </text>
        </g>
      </svg>

      <View className='atlas-pins-layer'>
        {ALL_CATALOG_IDS.map((id) => {
          const c = COMPANIES[id];
          const leftPct = `${((c.atlas.x / 360) * 100).toFixed(2)}%`;
          const topPct = `${((c.atlas.y / 300) * 100).toFixed(2)}%`;
          const isOwned = ownedSet.has(id);

          if (isOwned) {
            return (
              <View
                key={id}
                className='atlas-pin owned'
                style={{ left: leftPct, top: topPct }}
                onClick={() => onOpenCompany(id)}
              >
                <View className='atlas-pin-pulse' />
                <View className='atlas-pin-avatar'>
                  <ToyFigure id={id} showFx={false} />
                </View>
                <Text className='atlas-pin-label'>{c.atlas.city}</Text>
              </View>
            );
          }

          return (
            <View
              key={id}
              className='atlas-pin unowned'
              style={{ left: leftPct, top: topPct }}
              onClick={onOpenCatalog}
            >
              <View className='atlas-pin-dot'>＋</View>
              <Text className='atlas-pin-label muted'>{c.atlas.city}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
};
