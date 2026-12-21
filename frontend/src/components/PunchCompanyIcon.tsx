import React from 'react';
import { View, Text } from '@tarojs/components';
import type { CompanyId } from '@/domain/types';

interface PunchCompanyIconProps {
  id: CompanyId;
  size?: number;
  retired?: boolean;
}

const WEAPP_FALLBACK_LABEL: Record<CompanyId, string> = {
  moutai: '茅',
  wuliangye: '五',
  cmb: '招',
  midea: '美',
  cypc: '电',
  shenhua: '华',
  tencent: '腾',
  yili: '伊',
};

/**
 * 1984 Classic Mac / Braun 精密单色墨黑蚀刻线稿印记（1.5px 等粗几何线条）
 * 彻底去卡通粗黑描边与杂乱填色，像钢印一样压印在 20 孔打孔卡孔位中
 */
export const PunchCompanyIcon: React.FC<PunchCompanyIconProps> = ({
  id,
  size = 24,
  retired = false,
}) => {
  if (process.env.TARO_ENV === 'weapp') {
    return (
      <View
        className={`punch-company-icon-weapp ${retired ? 'is-retired' : ''}`}
        style={{ width: `${size}px`, height: `${size}px` }}
      >
        <Text>{WEAPP_FALLBACK_LABEL[id] || '●'}</Text>
      </View>
    );
  }

  const ink = '#1D2123';
  const tint = 'rgba(29, 33, 35, 0.08)';

  const renderArtwork = () => {
    switch (id) {
      // 1. 贵州茅台：极简乳白瓷瓶轮廓 + 经典斜标刻线
      case 'moutai':
        return (
          <>
            <rect x='13' y='4.5' width='6' height='3' rx='1' fill={ink} />
            <path d='M14 7.5V10.5M18 7.5V10.5' stroke={ink} strokeWidth='1.5' />
            <path
              d='M11 14C11 11.8 12.4 10.5 14 10.5H18C19.6 10.5 21 11.8 21 14V25.5C21 26.6 20.1 27.5 19 27.5H13C11.9 27.5 11 26.6 11 25.5V14Z'
              fill={tint}
              stroke={ink}
              strokeWidth='1.5'
              strokeLinejoin='round'
            />
            <path d='M11.3 18.2L20.7 15.2' stroke={ink} strokeWidth='1.4' />
            <path d='M11.3 21.6L20.7 18.6' stroke={ink} strokeWidth='1.4' />
          </>
        );

      // 2. 五粮液：极简多棱水晶瓶轮廓 + 菱形微标
      case 'wuliangye':
        return (
          <>
            <rect x='13.2' y='4.5' width='5.6' height='3' rx='1' fill={ink} />
            <path
              d='M13.5 9.5H18.5L22 14.5C22.4 15.1 22.5 15.8 22.3 16.5L19.8 26C19.5 26.9 18.7 27.5 17.8 27.5H14.2C13.3 27.5 12.5 26.9 12.2 26L9.7 16.5C9.5 15.8 9.6 15.1 10 14.5L13.5 9.5Z'
              fill={tint}
              stroke={ink}
              strokeWidth='1.5'
              strokeLinejoin='round'
            />
            <path
              d='M16 14.5L18.5 18L16 21.5L13.5 18L16 14.5Z'
              stroke={ink}
              strokeWidth='1.35'
              strokeLinejoin='round'
            />
          </>
        );

      // 3. 招商银行：极简古典银行廊柱建筑符号
      case 'cmb':
        return (
          <>
            <path
              d='M6 12.5L16 6.5L26 12.5H6Z'
              fill={tint}
              stroke={ink}
              strokeWidth='1.5'
              strokeLinejoin='round'
            />
            <line x1='9.5' y1='12.5' x2='9.5' y2='22.5' stroke={ink} strokeWidth='1.5' strokeLinecap='round' />
            <line x1='13.8' y1='12.5' x2='13.8' y2='22.5' stroke={ink} strokeWidth='1.5' strokeLinecap='round' />
            <line x1='18.2' y1='12.5' x2='18.2' y2='22.5' stroke={ink} strokeWidth='1.5' strokeLinecap='round' />
            <line x1='22.5' y1='12.5' x2='22.5' y2='22.5' stroke={ink} strokeWidth='1.5' strokeLinecap='round' />
            <line x1='6' y1='22.5' x2='26' y2='22.5' stroke={ink} strokeWidth='1.5' strokeLinecap='round' />
            <line x1='5' y1='25.5' x2='27' y2='25.5' stroke={ink} strokeWidth='1.6' strokeLinecap='round' />
          </>
        );

      // 4. 美的集团：Dieter Rams / Braun 风格极简风扇机箱
      case 'midea':
        return (
          <>
            <rect
              x='5'
              y='8.5'
              width='22'
              height='15.5'
              rx='2.5'
              fill={tint}
              stroke={ink}
              strokeWidth='1.5'
            />
            <circle cx='12.5' cy='16.2' r='4.8' stroke={ink} strokeWidth='1.4' />
            <circle cx='12.5' cy='16.2' r='1.3' fill={ink} />
            <path
              d='M12.5 11.8V14.6M16.2 18.2L13.8 16.9M8.8 18.2L11.2 16.9'
              stroke={ink}
              strokeWidth='1.3'
              strokeLinecap='round'
            />
            <line x1='20.2' y1='13' x2='23.8' y2='13' stroke={ink} strokeWidth='1.4' strokeLinecap='round' />
            <line x1='20.2' y1='16.2' x2='23.8' y2='16.2' stroke={ink} strokeWidth='1.4' strokeLinecap='round' />
            <line x1='20.2' y1='19.4' x2='23.8' y2='19.4' stroke={ink} strokeWidth='1.4' strokeLinecap='round' />
            <line x1='8.5' y1='24' x2='8.5' y2='26' stroke={ink} strokeWidth='1.6' strokeLinecap='round' />
            <line x1='23.5' y1='24' x2='23.5' y2='26' stroke={ink} strokeWidth='1.6' strokeLinecap='round' />
          </>
        );

      // 5. 长江电力：水电大坝 + 几何闪电 + 水波线
      case 'cypc':
        return (
          <>
            <path
              d='M6.5 22L10.5 9.5H21.5L25.5 22H6.5Z'
              fill={tint}
              stroke={ink}
              strokeWidth='1.5'
              strokeLinejoin='round'
            />
            <path
              d='M16.8 11.5L13.4 16.5H16.2L15.2 20.5L18.8 15.3H16L16.8 11.5Z'
              fill={ink}
            />
            <path
              d='M6 25.5C8.5 24 11 24 13.5 25.5C16 27 18.5 27 21 25.5C23.5 24 25 24.5 26.5 25.2'
              stroke={ink}
              strokeWidth='1.4'
              strokeLinecap='round'
            />
          </>
        );

      // 6. 中国神华：极简工业货运机车正视图
      case 'shenhua':
        return (
          <>
            <rect
              x='7.5'
              y='7.5'
              width='17'
              height='15'
              rx='3'
              fill={tint}
              stroke={ink}
              strokeWidth='1.5'
            />
            <rect x='10.5' y='10.8' width='11' height='5' rx='1' stroke={ink} strokeWidth='1.35' />
            <circle cx='11.5' cy='19.2' r='1.2' fill={ink} />
            <circle cx='20.5' cy='19.2' r='1.2' fill={ink} />
            <path d='M10 22.5L8 26.5M22 22.5L24 26.5M9.5 25H22.5' stroke={ink} strokeWidth='1.4' strokeLinecap='round' />
          </>
        );

      // 7. 腾讯控股：极简云端互联节点
      case 'tencent':
        return (
          <>
            <path
              d='M9.5 23.5H22.8C25.4 23.5 27.2 21.6 27.2 19.2C27.2 17 25.6 15.2 23.4 14.9C22.7 11.1 19.4 8.5 15.6 8.5C11.7 8.5 8.6 11.3 8.2 15C6.1 15.5 4.8 17.2 4.8 19.4C4.8 21.7 6.8 23.5 9.5 23.5Z'
              fill={tint}
              stroke={ink}
              strokeWidth='1.5'
              strokeLinejoin='round'
            />
            <circle cx='12.8' cy='17.2' r='1.5' fill={ink} />
            <circle cx='19.4' cy='17.2' r='1.5' fill={ink} />
            <line x1='14.3' y1='17.2' x2='17.9' y2='17.2' stroke={ink} strokeWidth='1.35' />
          </>
        );

      // 8. 伊利股份：极简鲜奶瓶符号
      case 'yili':
      default:
        return (
          <>
            <rect x='13' y='5' width='6' height='2.8' rx='1' fill={ink} />
            <path
              d='M13.5 7.8H18.5L21 13.5V25C21 26.4 19.9 27.5 18.5 27.5H13.5C12.1 27.5 11 26.4 11 25V13.5L13.5 7.8Z'
              fill={tint}
              stroke={ink}
              strokeWidth='1.5'
              strokeLinejoin='round'
            />
            <path
              d='M16 15.2C16 15.2 18.2 18 18.2 19.6C18.2 20.8 17.2 21.8 16 21.8C14.8 21.8 13.8 20.8 13.8 19.6C13.8 18 16 15.2 16 15.2Z'
              stroke={ink}
              strokeWidth='1.35'
              strokeLinejoin='round'
            />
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
        viewBox='0 0 32 32'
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
