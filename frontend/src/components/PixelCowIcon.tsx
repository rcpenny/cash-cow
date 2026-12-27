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
  liquor: '#c8161d',
  dairy: '#0077c8',
  finance: '#c8102e',
  industry: '#0092d8',
  auto: '#0066b3',
  energy: '#ea580c',
  utility: '#0068b7',
  pharma: '#007a5e',
  transport: '#1b365d',
  tech: '#0085d0',
};

interface PixelCowIconProps {
  companyId?: CompanyId;
  sector: PixelCowSector;
  size?: number;
  className?: string;
}

/** 统一圆角珐琅底板（含柔和顶部高光，保证 30 家公司视觉重心与尺寸完全齐整） */
const EnamelTile: React.FC<{ bg: string; light?: boolean }> = ({ bg, light = false }) => (
  <>
    <rect
      x='1'
      y='1'
      width='22'
      height='22'
      rx='5.5'
      fill={bg}
      stroke={light ? 'rgba(26, 30, 34, 0.14)' : 'rgba(0, 0, 0, 0.08)'}
      strokeWidth='0.8'
    />
    <path
      d='M6.5 1.8 H17.5 Q22.2 1.8 22.2 6.5 V8.5 Q12 6.5 1.8 8.5 V6.5 Q1.8 1.8 6.5 1.8 Z'
      fill={light ? 'rgba(255, 255, 255, 0.55)' : 'rgba(255, 255, 255, 0.14)'}
    />
  </>
);

/**
 * 30 家 A 股现金牛专属品牌色珐琅徽标（原创产品/行业几何意象，不复刻官方商标）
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
        // 贵州茅台：乳白瓷底 + 标志红盖斜飘带 + 琥珀金斜标
        return (
          <g>
            <EnamelTile bg='#faf6ee' light />
            <rect x='9.8' y='3.6' width='4.4' height='2.4' rx='0.8' fill='#c8161d' />
            <path d='M13.8 4.4 L17.6 6.8 L16.9 7.9 L13.5 5.8 Z' fill='#c8161d' />
            <path d='M9.8 6.2 H14.2 L15.6 8.8 V18.2 Q15.6 19.8 14 19.8 H10 Q8.4 19.8 8.4 18.2 V8.8 Z' fill='#ffffff' stroke='#e2dacb' strokeWidth='0.6' />
            <path d='M8.4 10.6 L15.6 9.1 V14.1 L8.4 15.6 Z' fill='#d8a33a' />
            <path d='M8.4 13.7 L15.6 12.2 V14.1 L8.4 15.6 Z' fill='#c8161d' />
            <rect x='8.4' y='17.9' width='7.2' height='1.9' rx='0.8' fill='#26292c' />
          </g>
        );
      case 'wuliangye':
        // 五粮液：浓香中国红底 + 帝王金盖与水晶多棱瓶
        return (
          <g>
            <EnamelTile bg='#c8161d' />
            <rect x='9.8' y='3.8' width='4.4' height='2.4' rx='0.8' fill='#f3c14b' />
            <path d='M8.6 7.4 H15.4 L17 10.4 L15.8 14 L14.8 19.2 Q14.6 20 13.7 20 H10.3 Q9.4 20 9.2 19.2 L8.2 14 L7 10.4 Z' fill='#fff8eb' />
            <path d='M12 7.4 H15.4 L17 10.4 L15.8 14 L14.8 19.2 H12 Z' fill='#f2e2c4' />
            <rect x='8.5' y='10.8' width='7' height='3.8' rx='1' fill='#c8161d' />
            <circle cx='12' cy='12.7' r='1.2' fill='#f3c14b' />
          </g>
        );
      case 'lzl':
        // 泸州老窖：国窖深红底 + 鎏金方瓶
        return (
          <g>
            <EnamelTile bg='#a8161c' />
            <rect x='9.5' y='4' width='5' height='2.4' rx='0.7' fill='#f0c14b' />
            <rect x='7.2' y='7' width='9.6' height='12.8' rx='1.8' fill='#f0c14b' />
            <rect x='9' y='9.4' width='6' height='7.8' rx='1' fill='#a8161c' />
            <rect x='10.6' y='11.6' width='2.8' height='3.4' rx='0.5' fill='#fff7e0' />
          </g>
        );
      case 'fenjiu':
        // 山西汾酒：青花瓷白底 + 钴蓝青花圆腹瓶
        return (
          <g>
            <EnamelTile bg='#f4f8fd' light />
            <rect x='10.2' y='3.8' width='3.6' height='2.2' rx='0.7' fill='#1c4e9c' />
            <rect x='10.6' y='6' width='2.8' height='2.4' fill='#dbeafe' />
            <ellipse cx='12' cy='14.2' rx='5.2' ry='6' fill='#ffffff' stroke='#1c4e9c' strokeWidth='1.1' />
            <path d='M7.2 12.8 Q12 11.2 16.8 12.8 V15.6 Q12 17.2 7.2 15.6 Z' fill='#1c4e9c' />
            <circle cx='12' cy='14.2' r='1.3' fill='#ffffff' />
          </g>
        );
      case 'yili':
        // 伊利股份：伊利天蓝底 + 纯白鲜奶盒 + 草原青绿腰带 + 红点
        return (
          <g>
            <EnamelTile bg='#0077c8' />
            <path d='M8.5 4.5 H15.5 L17 8 H7 Z' fill='#e0f2fe' />
            <rect x='7' y='8' width='10' height='11.6' rx='1.4' fill='#ffffff' />
            <rect x='7' y='11.8' width='10' height='4.2' fill='#5bb83b' />
            <circle cx='12' cy='13.9' r='1.3' fill='#e60012' />
          </g>
        );
      case 'haitian':
        // 海天味业：阳光红底 + 金标酱油瓶
        return (
          <g>
            <EnamelTile bg='#c8161d' />
            <rect x='9.8' y='3.8' width='4.4' height='2.4' rx='0.8' fill='#f5b82e' />
            <path d='M9.8 6.4 H14.2 L15.8 10.4 V18.4 Q15.8 19.8 14.4 19.8 H9.6 Q8.2 19.8 8.2 18.4 V10.4 Z' fill='#2b1b17' />
            <rect x='8.2' y='11.6' width='7.6' height='4.8' fill='#f5b82e' />
            <rect x='10' y='13.2' width='4' height='1.6' rx='0.6' fill='#c8161d' />
          </g>
        );
      case 'shuanghui':
        // 双汇发展：双汇红底 + 暖金徽带
        return (
          <g>
            <EnamelTile bg='#d81e27' />
            <rect x='4.5' y='8.2' width='15' height='7.6' rx='3.8' fill='#fff8eb' />
            <rect x='8.6' y='8.2' width='6.8' height='7.6' fill='#f5c142' />
            <circle cx='12' cy='12' r='1.9' fill='#d81e27' />
          </g>
        );
      case 'dongpeng':
        // 东鹏饮料：能量金底 + 烈焰红闪电
        return (
          <g>
            <EnamelTile bg='#f5b800' />
            <path d='M13.6 4.4 L7.6 13 H11.6 L10.2 19.6 L16.4 11 H12.4 Z' fill='#d81e27' />
          </g>
        );
      case 'cmb':
        // 招商银行：招行朱红底 + 向日葵暖金双环
        return (
          <g>
            <EnamelTile bg='#c8102e' />
            <circle cx='12' cy='12' r='6.2' fill='#f2be35' />
            <circle cx='12' cy='12' r='3.6' fill='#ffffff' />
            <rect x='11.1' y='9.8' width='1.8' height='4.4' rx='0.7' fill='#c8102e' />
          </g>
        );
      case 'abc':
        // 农业银行：农行翡翠绿底 + 白玉麦穗盾 + 金横杠
        return (
          <g>
            <EnamelTile bg='#009174' />
            <path d='M12 5 L17.2 8.8 V15.2 L12 19 L6.8 15.2 V8.8 Z' fill='#ffffff' />
            <rect x='11' y='8.2' width='2' height='7.6' rx='0.8' fill='#009174' />
            <rect x='9.2' y='11' width='5.6' height='2' rx='0.8' fill='#f2be35' />
          </g>
        );
      case 'pingan':
        // 中国平安：平安亮橙底 + 纯白守护盾 + 翡翠绿核
        return (
          <g>
            <EnamelTile bg='#ea5504' />
            <path d='M12 4.6 L18 7.2 V12.6 C18 16.2 15.3 18.6 12 19.8 C8.7 18.6 6 16.2 6 12.6 V7.2 Z' fill='#ffffff' />
            <rect x='10.8' y='9' width='2.4' height='6' rx='0.9' fill='#008c45' />
            <rect x='9' y='10.8' width='6' height='2.4' rx='0.9' fill='#008c45' />
          </g>
        );
      case 'midea':
        // 美的集团：美的青蓝底 + 极简纯白风扇叶片
        return (
          <g>
            <EnamelTile bg='#0092d8' />
            <rect x='4.4' y='5.8' width='15.2' height='12.4' rx='2.4' fill='#ffffff' />
            <circle cx='9.8' cy='12' r='3.6' fill='#0092d8' />
            <circle cx='9.8' cy='12' r='1.5' fill='#bae6fd' />
            <circle cx='17' cy='8.3' r='1' fill='#22c55e' />
            <rect x='14.6' y='10.8' width='3.4' height='1.2' rx='0.6' fill='#0092d8' />
            <rect x='14.6' y='13.2' width='3.4' height='1.2' rx='0.6' fill='#0092d8' />
            <rect x='14.6' y='15.6' width='3.4' height='1.2' rx='0.6' fill='#38bdf8' />
          </g>
        );
      case 'gree':
        // 格力电器：格力冷蓝底 + 纯白壁挂空调 + 冰蓝冷风条
        return (
          <g>
            <EnamelTile bg='#005bac' />
            <rect x='4.2' y='6' width='15.6' height='7.6' rx='2' fill='#ffffff' />
            <rect x='6' y='10.8' width='12' height='1.4' rx='0.7' fill='#005bac' />
            <rect x='7.2' y='15.2' width='1.8' height='3.2' rx='0.9' fill='#93c5fd' />
            <rect x='11.1' y='15.2' width='1.8' height='4.2' rx='0.9' fill='#ffffff' />
            <rect x='15' y='15.2' width='1.8' height='3.2' rx='0.9' fill='#93c5fd' />
          </g>
        );
      case 'haier':
        // 海尔智家：海尔宝蓝底 + 纯白滚筒洗衣机 + 冰蓝舱门
        return (
          <g>
            <EnamelTile bg='#004ea2' />
            <rect x='5.8' y='4.2' width='12.4' height='15.6' rx='2.2' fill='#ffffff' />
            <rect x='5.8' y='4.2' width='12.4' height='3.4' rx='1.6' fill='#dbeafe' />
            <circle cx='14.6' cy='5.9' r='0.8' fill='#e60012' />
            <circle cx='16.6' cy='5.9' r='0.8' fill='#0092d8' />
            <circle cx='12' cy='13.6' r='3.9' fill='#004ea2' />
            <circle cx='12' cy='13.6' r='2.2' fill='#bae6fd' />
          </g>
        );
      case 'fuyao':
        // 福耀玻璃：福耀深蓝底 + 汽车挡风玻璃高光折面
        return (
          <g>
            <EnamelTile bg='#00468c' />
            <path d='M6.2 7.2 H17.8 L19.8 16.8 H4.2 Z' fill='#bae6fd' />
            <path d='M8.4 7.2 H11.2 L8.8 16.8 H6 Z' fill='#ffffff' />
            <path d='M12.8 7.2 H14.4 L12 16.8 H10.4 Z' fill='#ffffff' opacity='0.7' />
          </g>
        );
      case 'cypc':
        // 长江电力：三峡水电蓝底 + 亮金电流 + 碧波大坝
        return (
          <g>
            <EnamelTile bg='#0068b7' />
            <path d='M13.2 4.2 L7.6 12.2 H11.6 L10.4 17.6 L16.4 9.8 H12.4 Z' fill='#fbbf24' />
            <path d='M4.5 18.2 Q8.2 16.6 12 18.2 Q15.8 19.8 19.5 18.2' stroke='#7dd3fc' strokeWidth='1.8' strokeLinecap='round' fill='none' />
          </g>
        );
      case 'huaneng_hydro':
        // 华能水电：华能钴蓝底 + 红金双波水电纹
        return (
          <g>
            <EnamelTile bg='#0055a5' />
            <path d='M5 10.5 Q8.5 7 12 10.5 Q15.5 14 19 10.5' stroke='#e60012' strokeWidth='2.2' strokeLinecap='round' fill='none' />
            <path d='M5 15 Q8.5 11.5 12 15 Q15.5 18.5 19 15' stroke='#7dd3fc' strokeWidth='2.2' strokeLinecap='round' fill='none' />
            <circle cx='12' cy='6.4' r='1.7' fill='#fbbf24' />
          </g>
        );
      case 'shenhua':
        // 中国神华：炭黑矿山底 + 能源红带 + 琥珀金矿斗
        return (
          <g>
            <EnamelTile bg='#1e293b' />
            <path d='M6.5 10.5 Q9.2 6.2 12 7.2 Q14.8 6 17.5 10.5 Z' fill='#f5b82e' />
            <path d='M4.8 10.4 H19.2 L17.4 16.2 H6.6 Z' fill='#d81e27' />
            <circle cx='8.6' cy='18.4' r='1.7' fill='#e2e8f0' />
            <circle cx='15.4' cy='18.4' r='1.7' fill='#e2e8f0' />
          </g>
        );
      case 'cnooc':
        // 中国海油：深海蓝底 + 亮金钻井塔 + 红焰 + 白浪
        return (
          <g>
            <EnamelTile bg='#004b93' />
            <path d='M12 4.6 L9.8 12 H14.2 Z' fill='#f5b82e' />
            <circle cx='12' cy='4.8' r='1.3' fill='#e60012' />
            <rect x='5.4' y='12' width='13.2' height='2.6' rx='0.8' fill='#ffffff' />
            <rect x='7.6' y='14.6' width='1.8' height='3' fill='#cbd5e1' />
            <rect x='14.6' y='14.6' width='1.8' height='3' fill='#cbd5e1' />
            <path d='M4.5 18.4 Q8.2 17 12 18.4 Q15.8 19.8 19.5 18.4' stroke='#7dd3fc' strokeWidth='1.7' strokeLinecap='round' fill='none' />
          </g>
        );
      case 'petrochina':
        // 中国石油：中石油红底 + 金黄油滴花瓣
        return (
          <g>
            <EnamelTile bg='#e60012' />
            <path d='M12 4.4 C12 4.4 17.4 10.4 17.4 14.4 A5.4 5.4 0 0 1 6.6 14.4 C6.6 10.4 12 4.4 12 4.4 Z' fill='#f7c600' />
            <circle cx='12' cy='14.6' r='2.5' fill='#e60012' />
          </g>
        );
      case 'sinopec':
        // 中国石化：纯净白底 + 石化红日环 + 深蓝底座
        return (
          <g>
            <EnamelTile bg='#fafbfd' light />
            <circle cx='12' cy='10.8' r='5.2' fill='#e60012' />
            <circle cx='12' cy='10.8' r='2.3' fill='#ffffff' />
            <rect x='5' y='15.8' width='14' height='3.2' rx='1.4' fill='#0055a5' />
          </g>
        );
      case 'shaanxi_coal':
        // 陕西煤业：乌金深灰底 + 烈焰橙金煤晶
        return (
          <g>
            <EnamelTile bg='#27272a' />
            <polygon points='12,4.5 17.8,9.8 15.6,18.4 8.4,18.4 6.2,9.8' fill='#ea580c' />
            <polygon points='12,7.2 15.2,10.6 13.8,16 10.2,16 8.8,10.6' fill='#fbbf24' />
          </g>
        );
      case 'cmcc':
        // 中国移动：移动天蓝底 + 标志嫩绿信号弧 + 白塔
        return (
          <g>
            <EnamelTile bg='#0085d0' />
            <path d='M12 9.4 L8.8 19.2 H15.2 Z' fill='#ffffff' />
            <circle cx='12' cy='8.2' r='1.9' fill='#8cc63f' />
            <path d='M8.4 6.2 A4.6 4.6 0 0 0 8.4 10.6' stroke='#8cc63f' strokeWidth='1.6' strokeLinecap='round' fill='none' />
            <path d='M15.6 6.2 A4.6 4.6 0 0 1 15.6 10.6' stroke='#8cc63f' strokeWidth='1.6' strokeLinecap='round' fill='none' />
          </g>
        );
      case 'ctcc':
        // 中国电信：电信蓝底 + 暖橙云网双弧
        return (
          <g>
            <EnamelTile bg='#005bac' />
            <path d='M6.5 14.5 A4.2 4.2 0 0 1 10.2 8.2 A4.6 4.6 0 0 1 18.2 11.4 A3.2 3.2 0 0 1 17 17.4 H7.8 A2.8 2.8 0 0 1 6.5 14.5 Z' fill='#ffffff' />
            <circle cx='14.8' cy='12.8' r='2.2' fill='#f37021' />
          </g>
        );
      case 'yunnan_baiyao':
        // 云南白药：本草翠绿底 + 纯白国药十字 + 朱红药丸心
        return (
          <g>
            <EnamelTile bg='#007a5e' />
            <rect x='10.2' y='5.6' width='3.6' height='12.8' rx='1.2' fill='#ffffff' />
            <rect x='5.6' y='10.2' width='12.8' height='3.6' rx='1.2' fill='#ffffff' />
            <circle cx='12' cy='12' r='2.1' fill='#c8102e' />
          </g>
        );
      case 'dong_e':
        // 东阿阿胶：御窑枣红底 + 鎏金滋补礼匣
        return (
          <g>
            <EnamelTile bg='#8f1922' />
            <rect x='5' y='6.8' width='14' height='10.4' rx='2' fill='#e5b548' />
            <rect x='5' y='10.8' width='14' height='2.4' fill='#8f1922' />
            <rect x='9.8' y='9' width='4.4' height='6' rx='0.9' fill='#fff8eb' />
            <rect x='11.2' y='10.6' width='1.6' height='2.8' rx='0.4' fill='#8f1922' />
          </g>
        );
      case 'daqin':
        // 大秦铁路：铁路深蓝底 + 重载电力机车 + 金黄灯带
        return (
          <g>
            <EnamelTile bg='#1b365d' />
            <rect x='6.2' y='5' width='11.6' height='11.6' rx='2.4' fill='#ffffff' />
            <rect x='7.8' y='6.8' width='8.4' height='4.2' rx='1' fill='#93c5fd' />
            <rect x='6.2' y='12.4' width='11.6' height='1.6' fill='#f5b800' />
            <circle cx='8.6' cy='15.1' r='0.9' fill='#e60012' />
            <circle cx='15.4' cy='15.1' r='0.9' fill='#e60012' />
            <rect x='7.2' y='17.8' width='9.6' height='1.6' rx='0.7' fill='#93c5fd' />
          </g>
        );
      case 'ninghu':
        // 宁沪高速：高速翡翠绿底 + 黄金双车道
        return (
          <g>
            <EnamelTile bg='#007a5e' />
            <path d='M8.4 4.8 H15.6 L18.8 19.2 H5.2 Z' fill='#1e293b' />
            <rect x='11.3' y='6.2' width='1.4' height='2.8' rx='0.5' fill='#f5b800' />
            <rect x='11.3' y='10.6' width='1.4' height='3.2' rx='0.5' fill='#f5b800' />
            <rect x='11.3' y='15.4' width='1.4' height='2.6' rx='0.5' fill='#f5b800' />
          </g>
        );
      case 'sipg':
        // 上港集团：海港蓝底 + 彩色集装箱 + 白色货轮
        return (
          <g>
            <EnamelTile bg='#0055a5' />
            <rect x='6' y='6.4' width='4.2' height='4' rx='0.8' fill='#e60012' />
            <rect x='10.8' y='6.4' width='4.2' height='4' rx='0.8' fill='#f5b800' />
            <rect x='15.5' y='7.4' width='2.6' height='3' rx='0.6' fill='#38bdf8' />
            <path d='M4.6 11.2 H19.4 L17.2 16.8 H6.8 Z' fill='#ffffff' />
            <path d='M5 18.6 Q8.5 17.4 12 18.6 Q15.5 19.8 19 18.6' stroke='#7dd3fc' strokeWidth='1.5' strokeLinecap='round' fill='none' />
          </g>
        );
      case 'yutong':
        // 宇通客车：宇通蓝底 + 白色大巴 + 冰蓝车窗 + 金色车灯
        return (
          <g>
            <EnamelTile bg='#0066b3' />
            <rect x='4.6' y='6.2' width='14.8' height='10.2' rx='2.4' fill='#ffffff' />
            <rect x='6.2' y='8' width='5.2' height='3.8' rx='0.9' fill='#38bdf8' />
            <rect x='12.4' y='8' width='5.4' height='3.8' rx='0.9' fill='#38bdf8' />
            <rect x='6.2' y='13.2' width='2.4' height='1.4' rx='0.6' fill='#f5b800' />
            <rect x='15.4' y='13.2' width='2.4' height='1.4' rx='0.6' fill='#f5b800' />
            <circle cx='8.4' cy='17.6' r='1.7' fill='#1e293b' />
            <circle cx='15.6' cy='17.6' r='1.7' fill='#1e293b' />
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
            <EnamelTile bg='#c8161d' />
            <rect x='10' y='4.2' width='4' height='2.4' rx='0.8' fill='#f3c14b' />
            <path d='M10 6.8 H14 L15.8 10 V18.2 Q15.8 19.6 14.4 19.6 H9.6 Q8.2 19.6 8.2 18.2 V10 Z' fill='#ffffff' />
            <rect x='9.2' y='11.2' width='5.6' height='4.4' rx='0.9' fill='#f3c14b' />
          </g>
        );
      case 'dairy':
        return (
          <g>
            <EnamelTile bg='#0077c8' />
            <rect x='7.5' y='6.5' width='9' height='12.5' rx='1.5' fill='#ffffff' />
            <rect x='7.5' y='11.2' width='9' height='4' fill='#5bb83b' />
          </g>
        );
      case 'finance':
        return (
          <g>
            <EnamelTile bg='#c8102e' />
            <path d='M5 10 L12 5.2 L19 10 Z' fill='#f2be35' />
            <rect x='6.8' y='11.2' width='2' height='5.8' rx='0.6' fill='#ffffff' />
            <rect x='11' y='11.2' width='2' height='5.8' rx='0.6' fill='#f2be35' />
            <rect x='15.2' y='11.2' width='2' height='5.8' rx='0.6' fill='#ffffff' />
            <rect x='5.2' y='17.6' width='13.6' height='1.8' rx='0.8' fill='#ffffff' />
          </g>
        );
      case 'industry':
        return (
          <g>
            <EnamelTile bg='#0092d8' />
            <rect x='4.8' y='6.2' width='14.4' height='11.6' rx='2.2' fill='#ffffff' />
            <circle cx='10' cy='12' r='3.2' fill='#0092d8' />
          </g>
        );
      case 'auto':
        return (
          <g>
            <EnamelTile bg='#0066b3' />
            <rect x='4.8' y='6.8' width='14.4' height='9.4' rx='2.2' fill='#ffffff' />
            <circle cx='8.6' cy='17.4' r='1.7' fill='#1e293b' />
            <circle cx='15.4' cy='17.4' r='1.7' fill='#1e293b' />
          </g>
        );
      case 'utility':
        return (
          <g>
            <EnamelTile bg='#0068b7' />
            <path d='M13.2 4.6 L7.6 12.6 H11.6 L10.4 18.8 L16.4 10.6 H12.4 Z' fill='#fbbf24' />
          </g>
        );
      case 'energy':
        return (
          <g>
            <EnamelTile bg='#ea580c' />
            <path d='M12 4.6 C12 4.6 17.2 10.4 17.2 14.2 A5.2 5.2 0 0 1 6.8 14.2 C6.8 10.4 12 4.6 12 4.6 Z' fill='#fbbf24' />
          </g>
        );
      case 'pharma':
        return (
          <g>
            <EnamelTile bg='#007a5e' />
            <rect x='10.4' y='6' width='3.2' height='12' rx='1' fill='#ffffff' />
            <rect x='6' y='10.4' width='12' height='3.2' rx='1' fill='#ffffff' />
          </g>
        );
      case 'transport':
        return (
          <g>
            <EnamelTile bg='#1b365d' />
            <path d='M4.8 11.4 H19.2 L17.2 16.8 H6.8 Z' fill='#ffffff' />
            <rect x='7' y='7' width='4.4' height='3.6' rx='0.7' fill='#f5b800' />
            <rect x='12.2' y='7' width='4.4' height='3.6' rx='0.7' fill='#e60012' />
          </g>
        );
      case 'tech':
      default:
        return (
          <g>
            <EnamelTile bg='#0085d0' />
            <path d='M12 9.4 L8.8 19 H15.2 Z' fill='#ffffff' />
            <circle cx='12' cy='8.2' r='2' fill='#8cc63f' />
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
