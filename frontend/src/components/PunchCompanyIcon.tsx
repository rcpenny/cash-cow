import React from 'react';
import { View, Text } from '@tarojs/components';
import type { CompanyId } from '@/domain/types';

interface PunchCompanyIconProps {
  id: CompanyId;
  size?: number;
  retired?: boolean;
}

const WEAPP_FALLBACK_EMOJI: Record<CompanyId, string> = {
  moutai: '🍶',
  wuliangye: '🍾',
  cmb: '🏛️',
  midea: '❄️',
  cypc: '⚡',
  shenhua: '🚂',
  tencent: '☁️',
  yili: '🥛',
};

/**
 * 与 PuncherIcon 同款复古波普手绘描边风格（#18181B 粗黑描边 + CASH COW 五色体系）
 * 用于 20 孔打孔卡已打孔位的公司专属微缩印记（去商标化原创插画）
 */
export const PunchCompanyIcon: React.FC<PunchCompanyIconProps> = ({
  id,
  size = 34,
  retired = false,
}) => {
  if (process.env.TARO_ENV === 'weapp') {
    return (
      <View
        className={`punch-company-icon-weapp ${retired ? 'is-retired' : ''}`}
        style={{ width: `${size}px`, height: `${size}px` }}
      >
        <Text>{WEAPP_FALLBACK_EMOJI[id] || '●'}</Text>
      </View>
    );
  }

  const renderArtwork = () => {
    switch (id) {
      // 1. 飞天茅台酒：经典乳白瓷瓶 + 波普红帽 + 红斜飘带 + 复古红金酒标
      case 'moutai':
        return (
          <>
            {/* 红色瓶帽 */}
            <rect
              x='19'
              y='5'
              width='10'
              height='5.5'
              rx='2'
              fill='#DC2E24'
              stroke='#18181B'
              strokeWidth='2'
            />
            {/* 飘逸红丝带 */}
            <path
              d='M28 8.5C32.5 8 35 10.2 35.5 13.5C33 13 31 12.2 28.5 11.2'
              fill='#DC2E24'
              stroke='#18181B'
              strokeWidth='1.7'
              strokeLinejoin='round'
            />
            {/* 瓶颈 */}
            <rect
              x='20.5'
              y='10.5'
              width='7'
              height='4.5'
              fill='#FFFDF7'
              stroke='#18181B'
              strokeWidth='1.9'
            />
            {/* 经典乳白瓷瓶身 */}
            <path
              d='M15 21C15 17 17.8 14.5 20.5 14.5H27.5C30.2 14.5 33 17 33 21V39C33 41.2 31.2 43 29 43H19C16.8 43 15 41.2 15 39V21Z'
              fill='#FFFDF7'
              stroke='#18181B'
              strokeWidth='2'
              strokeLinejoin='round'
            />
            {/* 经典红金斜标带 */}
            <path
              d='M15.8 25.5L32.2 20.5V27L15.8 32V25.5Z'
              fill='#DC2E24'
              stroke='#18181B'
              strokeWidth='1.5'
              strokeLinejoin='round'
            />
            <path
              d='M15.8 32L32.2 27V30.5L15.8 35.5V32Z'
              fill='#E09F1F'
              stroke='#18181B'
              strokeWidth='1.3'
              strokeLinejoin='round'
            />
            {/* 瓷瓶高光 */}
            <line
              x1='18.5'
              y1='19'
              x2='18.5'
              y2='23'
              stroke='#1B4B84'
              strokeOpacity='0.28'
              strokeWidth='1.8'
              strokeLinecap='round'
            />
          </>
        );

      // 2. 五粮液普五：透明水晶多棱鼓腹萝卜瓶 + 波普红金盖 + 金红标
      case 'wuliangye':
        return (
          <>
            {/* 红金宝塔瓶盖 */}
            <rect
              x='19.5'
              y='5'
              width='9'
              height='5.5'
              rx='2'
              fill='#DC2E24'
              stroke='#18181B'
              strokeWidth='2'
            />
            <rect
              x='18.5'
              y='10'
              width='11'
              height='3.5'
              rx='1.2'
              fill='#E09F1F'
              stroke='#18181B'
              strokeWidth='1.7'
            />
            {/* 标志性鼓腹多棱水晶瓶身（上宽下收） */}
            <path
              d='M20 13.5H28L34.5 21.5C35.2 22.4 35.4 23.6 35 24.7L30.5 40.5C30.1 42 28.8 43 27.2 43H20.8C19.2 43 17.9 42 17.5 40.5L13 24.7C12.6 23.6 12.8 22.4 13.5 21.5L20 13.5Z'
              fill='#EAF4FC'
              stroke='#18181B'
              strokeWidth='2'
              strokeLinejoin='round'
            />
            {/* 水晶瓶肩折光棱线 */}
            <path
              d='M17.5 22.5L20 40.5M30.5 22.5L28 40.5'
              stroke='#1B4B84'
              strokeOpacity='0.3'
              strokeWidth='1.4'
              strokeLinecap='round'
            />
            {/* 居中波普红金酒标 */}
            <rect
              x='17.5'
              y='22.5'
              width='13'
              height='11'
              rx='2.5'
              fill='#DC2E24'
              stroke='#18181B'
              strokeWidth='1.6'
            />
            <circle cx='24' cy='28' r='3.1' fill='#E09F1F' stroke='#18181B' strokeWidth='1.3' />
          </>
        );

      // 3. 招商银行风格的银行：波普红屋檐古典银行金库 + 暖白廊柱 + 红色拱门/金徽
      case 'cmb':
        return (
          <>
            {/* 银行三角山花屋顶（招行标志性暖红屋顶） */}
            <path
              d='M6.5 18.5L24 7.5L41.5 18.5H6.5Z'
              fill='#DC2E24'
              stroke='#18181B'
              strokeWidth='2'
              strokeLinejoin='round'
            />
            {/* 屋顶金色圆徽（去商标化金日/铜钱意象） */}
            <circle cx='24' cy='14.2' r='2.6' fill='#E09F1F' stroke='#18181B' strokeWidth='1.4' />
            {/* 屋檐横梁 */}
            <rect
              x='8.5'
              y='18.5'
              width='31'
              height='4'
              rx='1.2'
              fill='#FFFDF7'
              stroke='#18181B'
              strokeWidth='1.8'
            />
            {/* 银行主体背景 */}
            <rect
              x='10.5'
              y='22.5'
              width='27'
              height='14.5'
              fill='#F5E7C6'
              stroke='#18181B'
              strokeWidth='1.8'
            />
            {/* 四根经典罗马廊柱 */}
            <rect x='12.5' y='22.5' width='3.8' height='14.5' fill='#FFFDF7' stroke='#18181B' strokeWidth='1.5' />
            <rect x='19' y='22.5' width='3.8' height='14.5' fill='#FFFDF7' stroke='#18181B' strokeWidth='1.5' />
            <rect x='25.2' y='22.5' width='3.8' height='14.5' fill='#FFFDF7' stroke='#18181B' strokeWidth='1.5' />
            <rect x='31.7' y='22.5' width='3.8' height='14.5' fill='#FFFDF7' stroke='#18181B' strokeWidth='1.5' />
            {/* 钴蓝大理石底座台阶 */}
            <rect
              x='7'
              y='37'
              width='34'
              height='5'
              rx='2'
              fill='#1B4B84'
              stroke='#18181B'
              strokeWidth='1.9'
            />
          </>
        );

      // 4. 美的空调外机：圆润白灰机箱 + 左侧钴蓝大风扇叶 + 右侧散热格栅 + 底部支架与铜管
      case 'midea':
        return (
          <>
            {/* 外机底部两个钴蓝安装脚架 */}
            <rect x='10' y='37.5' width='6.5' height='4' rx='1.2' fill='#1B4B84' stroke='#18181B' strokeWidth='1.7' />
            <rect x='31.5' y='37.5' width='6.5' height='4' rx='1.2' fill='#1B4B84' stroke='#18181B' strokeWidth='1.7' />
            {/* 右侧铜管接口 */}
            <path
              d='M41 29H44V34.5H41'
              fill='#E09F1F'
              stroke='#18181B'
              strokeWidth='1.7'
              strokeLinejoin='round'
            />
            {/* 空调外机主箱体 */}
            <rect
              x='6'
              y='11'
              width='35'
              height='27'
              rx='4.5'
              fill='#FFFDF7'
              stroke='#18181B'
              strokeWidth='2'
            />
            {/* 顶部钴蓝装饰条 */}
            <path
              d='M6.8 15.5H40.2'
              stroke='#1B4B84'
              strokeOpacity='0.25'
              strokeWidth='1.6'
            />
            {/* 左侧圆形大风口网罩 */}
            <circle cx='18.5' cy='25' r='9.5' fill='#EAF4FC' stroke='#18181B' strokeWidth='1.9' />
            {/* 风扇三叶（美的蓝） */}
            <path
              d='M18.5 25C16.5 20.5 19.5 17.5 22 19.5C23.5 20.8 21.2 23.8 18.5 25Z'
              fill='#1B4B84'
              stroke='#18181B'
              strokeWidth='1.2'
            />
            <path
              d='M18.5 25C23 25.2 24.5 28.8 21.8 30.2C20.2 31 18.8 28.2 18.5 25Z'
              fill='#1B4B84'
              stroke='#18181B'
              strokeWidth='1.2'
            />
            <path
              d='M18.5 25C14.8 27.8 11.5 25.5 13 22.6C13.8 21.1 16.5 23 18.5 25Z'
              fill='#1B4B84'
              stroke='#18181B'
              strokeWidth='1.2'
            />
            {/* 风扇中心红点 */}
            <circle cx='18.5' cy='25' r='2.2' fill='#DC2E24' stroke='#18181B' strokeWidth='1.4' />
            {/* 右侧散热百叶格栅 + 品牌小红标点 */}
            <rect x='31.5' y='17.5' width='6' height='2.2' rx='1' fill='#DC2E24' />
            <line x1='31.5' y1='23' x2='37.5' y2='23' stroke='#18181B' strokeWidth='1.8' strokeLinecap='round' />
            <line x1='31.5' y1='27' x2='37.5' y2='27' stroke='#18181B' strokeWidth='1.8' strokeLinecap='round' />
            <line x1='31.5' y1='31' x2='37.5' y2='31' stroke='#18181B' strokeWidth='1.8' strokeLinecap='round' />
          </>
        );

      // 5. 长江电力：水电大坝 + 闪电
      case 'cypc':
        return (
          <>
            <path
              d='M8 34L14 14H34L40 34H8Z'
              fill='#1B4B84'
              stroke='#18181B'
              strokeWidth='2'
              strokeLinejoin='round'
            />
            <path
              d='M25 11L18 25H24L22 36L31 21H25L25 11Z'
              fill='#E09F1F'
              stroke='#18181B'
              strokeWidth='1.8'
              strokeLinejoin='round'
            />
            <path
              d='M7 38C11 35.5 15 35.5 19 38C23 40.5 27 40.5 31 38C35 35.5 39 35.5 41 37'
              stroke='#43A047'
              strokeWidth='2.4'
              strokeLinecap='round'
            />
          </>
        );

      // 6. 中国神华：运煤专列火车头
      case 'shenhua':
        return (
          <>
            <rect x='9' y='14' width='30' height='20' rx='5' fill='#334155' stroke='#18181B' strokeWidth='2' />
            <rect x='14' y='18' width='20' height='8' rx='2' fill='#EAF4FC' stroke='#18181B' strokeWidth='1.7' />
            <circle cx='16' cy='36' r='3.5' fill='#E09F1F' stroke='#18181B' strokeWidth='1.8' />
            <circle cx='32' cy='36' r='3.5' fill='#E09F1F' stroke='#18181B' strokeWidth='1.8' />
            <rect x='20' y='9' width='8' height='5' rx='1.5' fill='#DC2E24' stroke='#18181B' strokeWidth='1.8' />
          </>
        );

      // 7. 腾讯控股：云端数字生态
      case 'tencent':
        return (
          <>
            <path
              d='M13 35H35C39.4 35 42 32.2 42 28.5C42 25 39.5 22.4 36.2 22C35.2 15.8 29.8 11.5 23.5 11.5C17.2 11.5 12.2 16 11.5 22C8.2 22.8 6 25.5 6 28.8C6 32.3 9 35 13 35Z'
              fill='#EAF4FC'
              stroke='#18181B'
              strokeWidth='2'
              strokeLinejoin='round'
            />
            <circle cx='19' cy='25' r='2.3' fill='#1B4B84' />
            <circle cx='29' cy='25' r='2.3' fill='#43A047' />
            <path d='M19 25H29' stroke='#18181B' strokeWidth='1.7' />
          </>
        );

      // 8. 伊利股份：草原鲜奶瓶
      case 'yili':
      default:
        return (
          <>
            <rect x='19' y='6' width='10' height='5' rx='2' fill='#43A047' stroke='#18181B' strokeWidth='1.9' />
            <path
              d='M19.5 11H28.5L32 19V39C32 41 30.4 42.5 28.5 42.5H19.5C17.6 42.5 16 41 16 39V19L19.5 11Z'
              fill='#FFFDF7'
              stroke='#18181B'
              strokeWidth='2'
              strokeLinejoin='round'
            />
            <rect x='16.5' y='23' width='15' height='10' fill='#43A047' stroke='#18181B' strokeWidth='1.6' />
            <circle cx='24' cy='28' r='2.5' fill='#FFFDF7' />
          </>
        );
    }
  };

  return (
    <View
      className={`punch-company-icon-wrap ${retired ? 'is-retired' : ''}`}
      style={{ width: `${size}px`, height: `${size}px` }}
    >
      <svg
        viewBox='0 0 48 48'
        width={size}
        height={size}
        fill='none'
        xmlns='http://www.w3.org/2000/svg'
        className='punch-company-svg'
      >
        {renderArtwork()}
      </svg>
    </View>
  );
};
