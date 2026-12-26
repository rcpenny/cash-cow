import React from 'react';
import type { CompanyId, PhysicalType } from '@/domain/types';

export type PixelCowSector =
  | 'liquor'
  | 'dairy'
  | 'finance'
  | 'industry'
  | 'auto'
  | 'energy'
  | 'utility'
  | 'pharma'
  | 'transport'
  | 'tech';

export function resolvePixelCowSector(
  sectorLabel?: string,
  physicalType?: PhysicalType
): PixelCowSector {
  const s = sectorLabel || '';
  if (s.includes('白酒') || physicalType === 'wine-moutai' || physicalType === 'wine-wly') return 'liquor';
  if (s.includes('乳业') || s.includes('食品') || physicalType === 'dairy') return 'dairy';
  if (s.includes('医药') || s.includes('中药') || s.includes('药')) return 'pharma';
  if (s.includes('交运') || s.includes('高速') || s.includes('铁路') || s.includes('港口')) return 'transport';
  if (s.includes('通信') || s.includes('科技') || physicalType === 'tech-cloud') return 'tech';
  if (s.includes('水电') || s.includes('公用') || physicalType === 'hydro') return 'utility';
  if (s.includes('能源') || s.includes('煤') || s.includes('油') || physicalType === 'energy') return 'energy';
  if (s.includes('金融') || s.includes('银行') || s.includes('大行') || s.includes('保险') || physicalType === 'bank') return 'finance';
  if (s.includes('汽车')) return 'auto';
  if (s.includes('工业') || s.includes('制造') || physicalType === 'appliance') return 'industry';
  return 'liquor';
}

export const SECTOR_LED_COLOR: Record<PixelCowSector, string> = {
  liquor: '#d4382c',
  dairy: '#3b9448',
  finance: '#224c80',
  industry: '#3b9448',
  auto: '#224c80',
  energy: '#e0a124',
  utility: '#224c80',
  pharma: '#d4382c',
  transport: '#26292c',
  tech: '#3b9448',
};

interface PixelCowIconProps {
  companyId?: CompanyId;
  sector: PixelCowSector;
  size?: number;
  className?: string;
}

/**
 * 1984 Snow White 五彩珐琅微标风（无黑描边、按公司专属代表产品定制，缺省回退行业模板）
 */
export const PixelCowIcon: React.FC<PixelCowIconProps> = ({
  companyId,
  sector,
  size = 22,
  className = '',
}) => {
  const renderByCompany = (): React.ReactNode | null => {
    switch (companyId) {
      case 'moutai':
        // 贵州茅台：经典乳白圆柱瓷瓶 + 红盖斜飘带 + 标志性斜金标
        return (
          <g>
            <rect x='9.5' y='2' width='5' height='3' rx='1' fill='#d4382c' />
            <path d='M14.2 3.2 L18.6 6.2 L17.6 7.5 L13.8 4.8 Z' fill='#d4382c' />
            <path d='M9.6 5.2 H14.4 L16.2 8.2 V19.5 Q16.2 21.5 14.2 21.5 H9.8 Q7.8 21.5 7.8 19.5 V8.2 Z' fill='#fdfcf8' />
            <path d='M7.8 10.5 L16.2 8.8 V14.5 L7.8 16.2 Z' fill='#e0a124' />
            <path d='M7.8 14.2 L16.2 12.5 V14.5 L7.8 16.2 Z' fill='#d4382c' />
            <rect x='7.8' y='19.2' width='8.4' height='2.3' rx='1' fill='#26292c' />
          </g>
        );
      case 'wuliangye':
        // 五粮液：标志性多棱水晶萝卜瓶（上宽下收）+ 琥珀金盖 + 红金腰标
        return (
          <g>
            <rect x='9.5' y='2' width='5' height='2.8' rx='1' fill='#e0a124' />
            <rect x='10.2' y='4.8' width='3.6' height='2' fill='#d4382c' />
            {/* 标志性鼓肩收腰水晶多棱瓶身 */}
            <path d='M8 6.8 H16 L18 10.2 L16.6 14.2 L15.5 20.5 Q15.2 21.5 14 21.5 H10 Q8.8 21.5 8.5 20.5 L7.4 14.2 L6 10.2 Z' fill='#dfe9f0' />
            <path d='M12 6.8 L16 6.8 L18 10.2 L16.6 14.2 L15.5 20.5 H12 Z' fill='#c8dae6' />
            <rect x='7.8' y='10.5' width='8.4' height='4.4' rx='1.2' fill='#d4382c' />
            <circle cx='12' cy='12.7' r='1.4' fill='#e0a124' />
          </g>
        );
      case 'lzl':
        // 泸州老窖：国窖方正红金瓷瓶
        return (
          <g>
            <rect x='9' y='2' width='6' height='3' rx='0.8' fill='#e0a124' />
            <rect x='6.5' y='5.5' width='11' height='15.5' rx='2' fill='#d4382c' />
            <rect x='8.5' y='8.5' width='7' height='8' rx='1' fill='#e0a124' />
            <rect x='10' y='10.5' width='4' height='4' rx='0.6' fill='#d4382c' />
          </g>
        );
      case 'fenjiu':
        // 山西汾酒：青花瓷细颈圆腹瓶（钴蓝青花纹）
        return (
          <g>
            <rect x='10' y='2' width='4' height='2.6' rx='0.8' fill='#224c80' />
            <rect x='10.4' y='4.6' width='3.2' height='3.2' fill='#fdfcf8' />
            <ellipse cx='12' cy='14.5' rx='5.8' ry='7' fill='#fdfcf8' />
            <path d='M6.5 13 Q12 11 17.5 13 V16 Q12 18 6.5 16 Z' fill='#224c80' />
            <circle cx='12' cy='14.5' r='1.4' fill='#fdfcf8' />
          </g>
        );
      case 'cmb':
        // 招商银行：温暖向日葵红金徽章 + 蓝底私行牌
        return (
          <g>
            <rect x='3' y='3' width='18' height='18' rx='4.5' fill='#d4382c' />
            <circle cx='12' cy='12' r='5.5' fill='#e0a124' />
            <circle cx='12' cy='12' r='2.8' fill='#fdfcf8' />
            <rect x='11.2' y='10.2' width='1.6' height='3.6' rx='0.6' fill='#d4382c' />
          </g>
        );
      case 'abc':
        // 农业银行：翠绿麦穗盾徽 + 暖金底座
        return (
          <g>
            <rect x='3' y='3' width='18' height='18' rx='4.5' fill='#3b9448' />
            <path d='M12 6 L16.5 9.5 V14.5 L12 18 L7.5 14.5 V9.5 Z' fill='#fdfcf8' />
            <rect x='11' y='8.5' width='2' height='7' rx='0.8' fill='#3b9448' />
            <rect x='9.5' y='11' width='5' height='2' rx='0.8' fill='#e0a124' />
          </g>
        );
      case 'pingan':
        // 中国平安：守护盾牌（琥珀橙 + 暖白）
        return (
          <g>
            <path d='M12 2.5 L19.5 5.5 V12.5 C19.5 17 16 20 12 21.5 C8 20 4.5 17 4.5 12.5 V5.5 Z' fill='#e0a124' />
            <path d='M12 5.5 L16.8 7.5 V12.2 C16.8 15.2 14.6 17.3 12 18.4 C9.4 17.3 7.2 15.2 7.2 12.2 V7.5 Z' fill='#fdfcf8' />
            <rect x='10.6' y='9' width='2.8' height='6' rx='1' fill='#d4382c' />
          </g>
        );
      case 'midea':
        // 美的集团：智能空调外机（暖白机身 + 钴蓝大风扇 + 翠绿灯）
        return (
          <g>
            <rect x='2' y='4.5' width='20' height='15' rx='3' fill='#fdfcf8' />
            <circle cx='9.2' cy='12' r='4.6' fill='#224c80' />
            <circle cx='9.2' cy='12' r='2' fill='#fdfcf8' />
            <circle cx='18.4' cy='7.4' r='1.2' fill='#3b9448' />
            <rect x='15.6' y='10.4' width='4.2' height='1.4' rx='0.7' fill='#26292c' />
            <rect x='15.6' y='13.2' width='4.2' height='1.4' rx='0.7' fill='#26292c' />
            <rect x='15.6' y='16' width='4.2' height='1.4' rx='0.7' fill='#e0a124' />
          </g>
        );
      case 'gree':
        // 格力电器：硬朗壁挂空调（蓝白极简机身 + 冷风出风口）
        return (
          <g>
            <rect x='2' y='5' width='20' height='10' rx='2.5' fill='#224c80' />
            <rect x='4' y='7' width='16' height='3.2' rx='1' fill='#fdfcf8' />
            <rect x='4.5' y='12' width='15' height='1.5' rx='0.7' fill='#e0a124' />
            <rect x='6' y='17' width='2' height='3.5' rx='1' fill='#224c80' opacity='0.55' />
            <rect x='11' y='17' width='2' height='4.5' rx='1' fill='#224c80' opacity='0.75' />
            <rect x='16' y='17' width='2' height='3.5' rx='1' fill='#224c80' opacity='0.55' />
          </g>
        );
      case 'haier':
        // 海尔智家：滚筒洗衣机（暖白机身 + 钴蓝圆窗 + 红绿按键）
        return (
          <g>
            <rect x='4' y='2.5' width='16' height='19' rx='2.8' fill='#fdfcf8' />
            <rect x='4' y='2.5' width='16' height='4.5' rx='2' fill='#224c80' />
            <circle cx='15.5' cy='4.8' r='1' fill='#e0a124' />
            <circle cx='18' cy='4.8' r='1' fill='#d4382c' />
            <circle cx='12' cy='14' r='4.8' fill='#224c80' />
            <circle cx='12' cy='14' r='2.8' fill='#dce8f5' />
          </g>
        );
      case 'fuyao':
        // 福耀玻璃：汽车前挡风玻璃高光折面
        return (
          <g>
            <path d='M5 6.5 H19 L21.5 17.5 H2.5 Z' fill='#224c80' />
            <path d='M6.5 8 H17.5 L19.4 16 H4.6 Z' fill='#dce8f5' />
            <path d='M8.5 8 H11.5 L8.8 16 H5.8 Z' fill='#fdfcf8' />
            <path d='M13.2 8 H14.8 L12.2 16 H10.6 Z' fill='#fdfcf8' opacity='0.75' />
          </g>
        );
      case 'haitian':
        // 海天味业：琥珀酱油玻璃瓶 + 红盖金标
        return (
          <g>
            <rect x='9.5' y='2' width='5' height='3' rx='1' fill='#d4382c' />
            <path d='M9.5 5.2 H14.5 L16.5 10 V19.5 Q16.5 21.5 14.5 21.5 H9.5 Q7.5 21.5 7.5 19.5 V10 Z' fill='#26292c' />
            <rect x='7.5' y='11.5' width='9' height='5.5' fill='#e0a124' />
            <rect x='9.5' y='13.4' width='5' height='1.6' rx='0.6' fill='#d4382c' />
          </g>
        );
      case 'dongpeng':
        // 东鹏饮料：金黄能量瓶 + 红闪电
        return (
          <g>
            <rect x='9.5' y='2' width='5' height='2.8' rx='1' fill='#d4382c' />
            <rect x='7.2' y='5' width='9.6' height='16.5' rx='2.5' fill='#e0a124' />
            <path d='M13.2 8 L9.2 13.8 H12 L10.8 18.5 L14.8 12.6 H12 Z' fill='#d4382c' />
          </g>
        );
      case 'shuanghui':
        // 双汇发展：朱红火腿/肉品标
        return (
          <g>
            <rect x='2.5' y='7.5' width='19' height='9' rx='4.5' fill='#d4382c' />
            <rect x='8' y='7.5' width='8' height='9' fill='#e0a124' />
            <circle cx='12' cy='12' r='2.2' fill='#fdfcf8' />
          </g>
        );
      case 'cnooc':
        // 中国海油：海上钻井平台（钴蓝海浪 + 琥珀塔架 + 红顶）
        return (
          <g>
            <path d='M12 2.5 L9.5 11.5 H14.5 Z' fill='#e0a124' />
            <circle cx='12' cy='3' r='1.4' fill='#d4382c' />
            <rect x='4' y='11.5' width='16' height='3.2' rx='1' fill='#26292c' />
            <rect x='6.5' y='14.7' width='2.2' height='4.3' fill='#26292c' />
            <rect x='15.3' y='14.7' width='2.2' height='4.3' fill='#26292c' />
            <rect x='2.5' y='18.8' width='19' height='2.6' rx='1.2' fill='#224c80' />
          </g>
        );
      case 'petrochina':
      case 'sinopec':
        // 中石油/中石化：复古红金油滴徽标
        return (
          <g>
            <path d='M12 2.5 C12 2.5 18.5 9.8 18.5 14.5 A6.5 6.5 0 0 1 5.5 14.5 C5.5 9.8 12 2.5 12 2.5 Z' fill='#d4382c' />
            <circle cx='12' cy='14.8' r='3.4' fill='#e0a124' />
          </g>
        );
      case 'dong_e':
        // 东阿阿胶：复古红金滋补礼匣
        return (
          <g>
            <rect x='3.5' y='5.5' width='17' height='13' rx='2.5' fill='#d4382c' />
            <rect x='3.5' y='10.5' width='17' height='3' fill='#e0a124' />
            <rect x='9.5' y='8.5' width='5' height='7' rx='1' fill='#fdfcf8' />
            <rect x='11' y='10.5' width='2' height='3' rx='0.5' fill='#d4382c' />
          </g>
        );
      case 'daqin':
        // 大秦铁路：重载电力机车头
        return (
          <g>
            <rect x='4.5' y='4' width='15' height='14' rx='3' fill='#26292c' />
            <rect x='6.5' y='6.5' width='11' height='5' rx='1.2' fill='#dce8f5' />
            <rect x='4.5' y='13.2' width='15' height='2' fill='#e0a124' />
            <circle cx='8' cy='16.2' r='1.1' fill='#d4382c' />
            <circle cx='16' cy='16.2' r='1.1' fill='#d4382c' />
            <rect x='6' y='19' width='12' height='2' rx='0.8' fill='#224c80' />
          </g>
        );
      case 'ninghu':
        // 宁沪高速：黄金双车道高速路
        return (
          <g>
            <path d='M7.5 3 H16.5 L20.5 21 H3.5 Z' fill='#26292c' />
            <rect x='11.2' y='5' width='1.6' height='3.5' rx='0.6' fill='#e0a124' />
            <rect x='11.2' y='10.5' width='1.6' height='4' rx='0.6' fill='#e0a124' />
            <rect x='11.2' y='16.5' width='1.6' height='3.5' rx='0.6' fill='#e0a124' />
          </g>
        );
      default:
        return null;
    }
  };

  const renderBySector = () => {
    switch (sector) {
      case 'liquor':
        return (
          <g>
            <rect x='9.5' y='2' width='5' height='3' rx='1' fill='#d4382c' />
            <path d='M9.8 5.5 H14.2 L16.8 9.2 V19.5 Q16.8 21.5 14.8 21.5 H9.2 Q7.2 21.5 7.2 19.5 V9.2 Z' fill='#fdfcf8' />
            <rect x='8.8' y='10.5' width='6.4' height='5.5' rx='1.2' fill='#e0a124' />
          </g>
        );
      case 'dairy':
        return (
          <g>
            <path d='M8 2.5 H16 L18 7 H6 Z' fill='#224c80' />
            <rect x='6' y='7' width='12' height='14' rx='1.8' fill='#fdfcf8' />
            <rect x='6' y='11.5' width='12' height='5' fill='#3b9448' />
            <circle cx='12' cy='14' r='1.5' fill='#fdfcf8' />
          </g>
        );
      case 'finance':
        return (
          <g>
            <path d='M2.8 9.2 L12 3 L21.2 9.2 Q21.5 9.8 20.6 9.8 H3.4 Q2.5 9.8 2.8 9.2 Z' fill='#224c80' />
            <circle cx='12' cy='6.8' r='1.3' fill='#e0a124' />
            <rect x='5' y='11' width='2.6' height='7' rx='0.8' fill='#26292c' />
            <rect x='10.7' y='11' width='2.6' height='7' rx='0.8' fill='#e0a124' />
            <rect x='16.4' y='11' width='2.6' height='7' rx='0.8' fill='#26292c' />
            <rect x='3' y='19' width='18' height='2.4' rx='1.1' fill='#224c80' />
          </g>
        );
      case 'industry':
        return (
          <g>
            <rect x='2' y='4.5' width='20' height='15' rx='3' fill='#fdfcf8' />
            <circle cx='9.2' cy='12' r='4.6' fill='#224c80' />
            <circle cx='9.2' cy='12' r='2' fill='#fdfcf8' />
            <circle cx='18.4' cy='7.4' r='1.2' fill='#3b9448' />
            <rect x='15.6' y='10.4' width='4.2' height='1.5' rx='0.7' fill='#26292c' />
            <rect x='15.6' y='13.2' width='4.2' height='1.5' rx='0.7' fill='#26292c' />
          </g>
        );
      case 'auto':
        return (
          <g>
            <rect x='2.5' y='5' width='19' height='12.5' rx='3' fill='#224c80' />
            <rect x='4.6' y='7.2' width='6.5' height='4.6' rx='1.2' fill='#fdfcf8' />
            <rect x='12.6' y='7.2' width='6.8' height='4.6' rx='1.2' fill='#fdfcf8' />
            <rect x='4.6' y='13.6' width='2.8' height='1.6' rx='0.8' fill='#e0a124' />
            <rect x='16.6' y='13.6' width='2.8' height='1.6' rx='0.8' fill='#e0a124' />
            <circle cx='7.5' cy='18.8' r='2.2' fill='#26292c' />
            <circle cx='16.5' cy='18.8' r='2.2' fill='#26292c' />
          </g>
        );
      case 'utility':
        return (
          <g>
            <path d='M13.8 2 L6.5 12.2 H11.8 L10.2 19.2 L17.5 9.2 H12.2 Z' fill='#e0a124' />
            <rect x='3' y='19.5' width='18' height='2.2' rx='1.1' fill='#224c80' />
          </g>
        );
      case 'energy':
        return (
          <g>
            <path d='M5.5 10.5 Q8.5 4.8 12 6.2 Q15.5 4.5 18.5 10.5 Z' fill='#26292c' />
            <path d='M3.5 10 H20.5 L18.5 16.8 H5.5 Z' fill='#e0a124' />
            <circle cx='8' cy='19.2' r='2.2' fill='#26292c' />
            <circle cx='16' cy='19.2' r='2.2' fill='#26292c' />
          </g>
        );
      case 'pharma':
        return (
          <g>
            <rect x='8.5' y='3.5' width='7' height='2.5' rx='1.2' fill='#26292c' />
            <rect x='3' y='6' width='18' height='14.5' rx='3' fill='#fdfcf8' />
            <rect x='10.6' y='9.2' width='2.8' height='8' rx='0.8' fill='#d4382c' />
            <rect x='8' y='11.8' width='8' height='2.8' rx='0.8' fill='#d4382c' />
          </g>
        );
      case 'transport':
        return (
          <g>
            <rect x='4.5' y='5.5' width='5' height='4.8' rx='1' fill='#d4382c' />
            <rect x='10.2' y='5.5' width='5' height='4.8' rx='1' fill='#e0a124' />
            <rect x='15.9' y='6.8' width='3.6' height='3.5' rx='0.9' fill='#3b9448' />
            <path d='M2.5 11 H21.5 L18.8 17.2 H5.2 Z' fill='#224c80' />
          </g>
        );
      case 'tech':
      default:
        return (
          <g>
            <path d='M12 7 L7.5 21 H16.5 Z' fill='#224c80' />
            <circle cx='12' cy='6.2' r='2.2' fill='#3b9448' />
            <rect x='6.2' y='4.2' width='1.8' height='4.6' rx='0.9' fill='#3b9448' />
            <rect x='16' y='4.2' width='1.8' height='4.6' rx='0.9' fill='#3b9448' />
            <rect x='3.4' y='2.8' width='1.6' height='7.4' rx='0.8' fill='#e0a124' />
            <rect x='19' y='2.8' width='1.6' height='7.4' rx='0.8' fill='#e0a124' />
          </g>
        );
    }
  };

  return (
    <svg
      viewBox='0 0 24 24'
      width={size}
      height={size}
      className={`product-badge-svg ${className}`.trim()}
      aria-hidden='true'
    >
      {renderByCompany() ?? renderBySector()}
    </svg>
  );
};
