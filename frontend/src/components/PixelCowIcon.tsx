import React from 'react';
import { Image } from '@tarojs/components';
import type { CompanyId, PhysicalType } from '@/domain/types';
import { svgToDataUri } from '@/platform/svgDataUri';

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
function enamelTile(bg: string, light = false): string {
  const stroke = light ? 'rgba(26,30,34,0.14)' : 'rgba(0,0,0,0.08)';
  const gloss = light ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.14)';
  return `<rect x="1" y="1" width="22" height="22" rx="5.5" fill="${bg}" stroke="${stroke}" stroke-width="0.8"/><path d="M6.5 1.8 H17.5 Q22.2 1.8 22.2 6.5 V8.5 Q12 6.5 1.8 8.5 V6.5 Q1.8 1.8 6.5 1.8 Z" fill="${gloss}"/>`;
}

function getCompanySvgBody(companyId?: CompanyId): string | null {
  switch (companyId) {
    case 'moutai':
      return `${enamelTile('#faf6ee', true)}<rect x="9.8" y="3.6" width="4.4" height="2.4" rx="0.8" fill="#c8161d"/><path d="M13.8 4.4 L17.6 6.8 L16.9 7.9 L13.5 5.8 Z" fill="#c8161d"/><path d="M9.8 6.2 H14.2 L15.6 8.8 V18.2 Q15.6 19.8 14 19.8 H10 Q8.4 19.8 8.4 18.2 V8.8 Z" fill="#ffffff" stroke="#e2dacb" stroke-width="0.6"/><path d="M8.4 10.6 L15.6 9.1 V14.1 L8.4 15.6 Z" fill="#d8a33a"/><path d="M8.4 13.7 L15.6 12.2 V14.1 L8.4 15.6 Z" fill="#c8161d"/><rect x="8.4" y="17.9" width="7.2" height="1.9" rx="0.8" fill="#26292c"/>`;
    case 'wuliangye':
      return `${enamelTile('#c8161d')}<rect x="9.8" y="3.8" width="4.4" height="2.4" rx="0.8" fill="#f3c14b"/><path d="M8.6 7.4 H15.4 L17 10.4 L15.8 14 L14.8 19.2 Q14.6 20 13.7 20 H10.3 Q9.4 20 9.2 19.2 L8.2 14 L7 10.4 Z" fill="#fff8eb"/><path d="M12 7.4 H15.4 L17 10.4 L15.8 14 L14.8 19.2 H12 Z" fill="#f2e2c4"/><rect x="8.5" y="10.8" width="7" height="3.8" rx="1" fill="#c8161d"/><circle cx="12" cy="12.7" r="1.2" fill="#f3c14b"/>`;
    case 'lzl':
      return `${enamelTile('#a8161c')}<rect x="9.5" y="4" width="5" height="2.4" rx="0.7" fill="#f0c14b"/><rect x="7.2" y="7" width="9.6" height="12.8" rx="1.8" fill="#f0c14b"/><rect x="9" y="9.4" width="6" height="7.8" rx="1" fill="#a8161c"/><rect x="10.6" y="11.6" width="2.8" height="3.4" rx="0.5" fill="#fff7e0"/>`;
    case 'fenjiu':
      return `${enamelTile('#f4f8fd', true)}<rect x="10.2" y="3.8" width="3.6" height="2.2" rx="0.7" fill="#1c4e9c"/><rect x="10.6" y="6" width="2.8" height="2.4" fill="#dbeafe"/><ellipse cx="12" cy="14.2" rx="5.2" ry="6" fill="#ffffff" stroke="#1c4e9c" stroke-width="1.1"/><path d="M7.2 12.8 Q12 11.2 16.8 12.8 V15.6 Q12 17.2 7.2 15.6 Z" fill="#1c4e9c"/><circle cx="12" cy="14.2" r="1.3" fill="#ffffff"/>`;
    case 'yili':
      return `${enamelTile('#0077c8')}<path d="M8.5 4.5 H15.5 L17 8 H7 Z" fill="#e0f2fe"/><rect x="7" y="8" width="10" height="11.6" rx="1.4" fill="#ffffff"/><rect x="7" y="11.8" width="10" height="4.2" fill="#5bb83b"/><circle cx="12" cy="13.9" r="1.3" fill="#e60012"/>`;
    case 'haitian':
      return `${enamelTile('#c8161d')}<rect x="9.8" y="3.8" width="4.4" height="2.4" rx="0.8" fill="#f5b82e"/><path d="M9.8 6.4 H14.2 L15.8 10.4 V18.4 Q15.8 19.8 14.4 19.8 H9.6 Q8.2 19.8 8.2 18.4 V10.4 Z" fill="#2b1b17"/><rect x="8.2" y="11.6" width="7.6" height="4.8" fill="#f5b82e"/><rect x="10" y="13.2" width="4" height="1.6" rx="0.6" fill="#c8161d"/>`;
    case 'shuanghui':
      return `${enamelTile('#d81e27')}<rect x="4.5" y="8.2" width="15" height="7.6" rx="3.8" fill="#fff8eb"/><rect x="8.6" y="8.2" width="6.8" height="7.6" fill="#f5c142"/><circle cx="12" cy="12" r="1.9" fill="#d81e27"/>`;
    case 'dongpeng':
      return `${enamelTile('#f5b800')}<path d="M13.6 4.4 L7.6 13 H11.6 L10.2 19.6 L16.4 11 H12.4 Z" fill="#d81e27"/>`;
    case 'cmb':
      return `${enamelTile('#c8102e')}<circle cx="12" cy="12" r="6.2" fill="#f2be35"/><circle cx="12" cy="12" r="3.6" fill="#ffffff"/><rect x="11.1" y="9.8" width="1.8" height="4.4" rx="0.7" fill="#c8102e"/>`;
    case 'abc':
      return `${enamelTile('#009174')}<path d="M12 5 L17.2 8.8 V15.2 L12 19 L6.8 15.2 V8.8 Z" fill="#ffffff"/><rect x="11" y="8.2" width="2" height="7.6" rx="0.8" fill="#009174"/><rect x="9.2" y="11" width="5.6" height="2" rx="0.8" fill="#f2be35"/>`;
    case 'pingan':
      return `${enamelTile('#ea5504')}<path d="M12 4.6 L18 7.2 V12.6 C18 16.2 15.3 18.6 12 19.8 C8.7 18.6 6 16.2 6 12.6 V7.2 Z" fill="#ffffff"/><rect x="10.8" y="9" width="2.4" height="6" rx="0.9" fill="#008c45"/><rect x="9" y="10.8" width="6" height="2.4" rx="0.9" fill="#008c45"/>`;
    case 'midea':
      return `${enamelTile('#0092d8')}<rect x="4.4" y="5.8" width="15.2" height="12.4" rx="2.4" fill="#ffffff"/><circle cx="9.8" cy="12" r="3.6" fill="#0092d8"/><circle cx="9.8" cy="12" r="1.5" fill="#bae6fd"/><circle cx="17" cy="8.3" r="1" fill="#22c55e"/><rect x="14.6" y="10.8" width="3.4" height="1.2" rx="0.6" fill="#0092d8"/><rect x="14.6" y="13.2" width="3.4" height="1.2" rx="0.6" fill="#0092d8"/><rect x="14.6" y="15.6" width="3.4" height="1.2" rx="0.6" fill="#38bdf8"/>`;
    case 'gree':
      return `${enamelTile('#005bac')}<rect x="4.2" y="6" width="15.6" height="7.6" rx="2" fill="#ffffff"/><rect x="6" y="10.8" width="12" height="1.4" rx="0.7" fill="#005bac"/><rect x="7.2" y="15.2" width="1.8" height="3.2" rx="0.9" fill="#93c5fd"/><rect x="11.1" y="15.2" width="1.8" height="4.2" rx="0.9" fill="#ffffff"/><rect x="15" y="15.2" width="1.8" height="3.2" rx="0.9" fill="#93c5fd"/>`;
    case 'haier':
      return `${enamelTile('#004ea2')}<rect x="5.8" y="4.2" width="12.4" height="15.6" rx="2.2" fill="#ffffff"/><rect x="5.8" y="4.2" width="12.4" height="3.4" rx="1.6" fill="#dbeafe"/><circle cx="14.6" cy="5.9" r="0.8" fill="#e60012"/><circle cx="16.6" cy="5.9" r="0.8" fill="#0092d8"/><circle cx="12" cy="13.6" r="3.9" fill="#004ea2"/><circle cx="12" cy="13.6" r="2.2" fill="#bae6fd"/>`;
    case 'fuyao':
      return `${enamelTile('#00468c')}<path d="M6.2 7.2 H17.8 L19.8 16.8 H4.2 Z" fill="#bae6fd"/><path d="M8.4 7.2 H11.2 L8.8 16.8 H6 Z" fill="#ffffff"/><path d="M12.8 7.2 H14.4 L12 16.8 H10.4 Z" fill="#ffffff" opacity="0.7"/>`;
    case 'cypc':
      return `${enamelTile('#0068b7')}<path d="M13.2 4.2 L7.6 12.2 H11.6 L10.4 17.6 L16.4 9.8 H12.4 Z" fill="#fbbf24"/><path d="M4.5 18.2 Q8.2 16.6 12 18.2 Q15.8 19.8 19.5 18.2" stroke="#7dd3fc" stroke-width="1.8" stroke-linecap="round" fill="none"/>`;
    case 'huaneng_hydro':
      return `${enamelTile('#0055a5')}<path d="M5 10.5 Q8.5 7 12 10.5 Q15.5 14 19 10.5" stroke="#e60012" stroke-width="2.2" stroke-linecap="round" fill="none"/><path d="M5 15 Q8.5 11.5 12 15 Q15.5 18.5 19 15" stroke="#7dd3fc" stroke-width="2.2" stroke-linecap="round" fill="none"/><circle cx="12" cy="6.4" r="1.7" fill="#fbbf24"/>`;
    case 'shenhua':
      return `${enamelTile('#1e293b')}<path d="M6.5 10.5 Q9.2 6.2 12 7.2 Q14.8 6 17.5 10.5 Z" fill="#f5b82e"/><path d="M4.8 10.4 H19.2 L17.4 16.2 H6.6 Z" fill="#d81e27"/><circle cx="8.6" cy="18.4" r="1.7" fill="#e2e8f0"/><circle cx="15.4" cy="18.4" r="1.7" fill="#e2e8f0"/>`;
    case 'cnooc':
      return `${enamelTile('#004b93')}<path d="M12 4.6 L9.8 12 H14.2 Z" fill="#f5b82e"/><circle cx="12" cy="4.8" r="1.3" fill="#e60012"/><rect x="5.4" y="12" width="13.2" height="2.6" rx="0.8" fill="#ffffff"/><rect x="7.6" y="14.6" width="1.8" height="3" fill="#cbd5e1"/><rect x="14.6" y="14.6" width="1.8" height="3" fill="#cbd5e1"/><path d="M4.5 18.4 Q8.2 17 12 18.4 Q15.8 19.8 19.5 18.4" stroke="#7dd3fc" stroke-width="1.7" stroke-linecap="round" fill="none"/>`;
    case 'petrochina':
      return `${enamelTile('#e60012')}<path d="M12 4.4 C12 4.4 17.4 10.4 17.4 14.4 A5.4 5.4 0 0 1 6.6 14.4 C6.6 10.4 12 4.4 12 4.4 Z" fill="#f7c600"/><circle cx="12" cy="14.6" r="2.5" fill="#e60012"/>`;
    case 'sinopec':
      return `${enamelTile('#fafbfd', true)}<circle cx="12" cy="10.8" r="5.2" fill="#e60012"/><circle cx="12" cy="10.8" r="2.3" fill="#ffffff"/><rect x="5" y="15.8" width="14" height="3.2" rx="1.4" fill="#0055a5"/>`;
    case 'shaanxi_coal':
      return `${enamelTile('#27272a')}<polygon points="12,4.5 17.8,9.8 15.6,18.4 8.4,18.4 6.2,9.8" fill="#ea580c"/><polygon points="12,7.2 15.2,10.6 13.8,16 10.2,16 8.8,10.6" fill="#fbbf24"/>`;
    case 'cmcc':
      return `${enamelTile('#0085d0')}<path d="M12 9.4 L8.8 19.2 H15.2 Z" fill="#ffffff"/><circle cx="12" cy="8.2" r="1.9" fill="#8cc63f"/><path d="M8.4 6.2 A4.6 4.6 0 0 0 8.4 10.6" stroke="#8cc63f" stroke-width="1.6" stroke-linecap="round" fill="none"/><path d="M15.6 6.2 A4.6 4.6 0 0 1 15.6 10.6" stroke="#8cc63f" stroke-width="1.6" stroke-linecap="round" fill="none"/>`;
    case 'ctcc':
      return `${enamelTile('#005bac')}<path d="M6.5 14.5 A4.2 4.2 0 0 1 10.2 8.2 A4.6 4.6 0 0 1 18.2 11.4 A3.2 3.2 0 0 1 17 17.4 H7.8 A2.8 2.8 0 0 1 6.5 14.5 Z" fill="#ffffff"/><circle cx="14.8" cy="12.8" r="2.2" fill="#f37021"/>`;
    case 'yunnan_baiyao':
      return `${enamelTile('#007a5e')}<rect x="10.2" y="5.6" width="3.6" height="12.8" rx="1.2" fill="#ffffff"/><rect x="5.6" y="10.2" width="12.8" height="3.6" rx="1.2" fill="#ffffff"/><circle cx="12" cy="12" r="2.1" fill="#c8102e"/>`;
    case 'dong_e':
      return `${enamelTile('#8f1922')}<rect x="5" y="6.8" width="14" height="10.4" rx="2" fill="#e5b548"/><rect x="5" y="10.8" width="14" height="2.4" fill="#8f1922"/><rect x="9.8" y="9" width="4.4" height="6" rx="0.9" fill="#fff8eb"/><rect x="11.2" y="10.6" width="1.6" height="2.8" rx="0.4" fill="#8f1922"/>`;
    case 'daqin':
      return `${enamelTile('#1b365d')}<rect x="6.2" y="5" width="11.6" height="11.6" rx="2.4" fill="#ffffff"/><rect x="7.8" y="6.8" width="8.4" height="4.2" rx="1" fill="#93c5fd"/><rect x="6.2" y="12.4" width="11.6" height="1.6" fill="#f5b800"/><circle cx="8.6" cy="15.1" r="0.9" fill="#e60012"/><circle cx="15.4" cy="15.1" r="0.9" fill="#e60012"/><rect x="7.2" y="17.8" width="9.6" height="1.6" rx="0.7" fill="#93c5fd"/>`;
    case 'ninghu':
      return `${enamelTile('#007a5e')}<path d="M8.4 4.8 H15.6 L18.8 19.2 H5.2 Z" fill="#1e293b"/><rect x="11.3" y="6.2" width="1.4" height="2.8" rx="0.5" fill="#f5b800"/><rect x="11.3" y="10.6" width="1.4" height="3.2" rx="0.5" fill="#f5b800"/><rect x="11.3" y="15.4" width="1.4" height="2.6" rx="0.5" fill="#f5b800"/>`;
    case 'sipg':
      return `${enamelTile('#0055a5')}<rect x="6" y="6.4" width="4.2" height="4" rx="0.8" fill="#e60012"/><rect x="10.8" y="6.4" width="4.2" height="4" rx="0.8" fill="#f5b800"/><rect x="15.5" y="7.4" width="2.6" height="3" rx="0.6" fill="#38bdf8"/><path d="M4.6 11.2 H19.4 L17.2 16.8 H6.8 Z" fill="#ffffff"/><path d="M5 18.6 Q8.5 17.4 12 18.6 Q15.5 19.8 19 18.6" stroke="#7dd3fc" stroke-width="1.5" stroke-linecap="round" fill="none"/>`;
    case 'yutong':
      return `${enamelTile('#0066b3')}<rect x="4.6" y="6.2" width="14.8" height="10.2" rx="2.4" fill="#ffffff"/><rect x="6.2" y="8" width="5.2" height="3.8" rx="0.9" fill="#38bdf8"/><rect x="12.4" y="8" width="5.4" height="3.8" rx="0.9" fill="#38bdf8"/><rect x="6.2" y="13.2" width="2.4" height="1.4" rx="0.6" fill="#f5b800"/><rect x="15.4" y="13.2" width="2.4" height="1.4" rx="0.6" fill="#f5b800"/><circle cx="8.4" cy="17.6" r="1.7" fill="#1e293b"/><circle cx="15.6" cy="17.6" r="1.7" fill="#1e293b"/>`;
    case 'zijin':
      return `${enamelTile('#6b21a8')}<polygon points="12,4.8 18.6,10.2 15.8,18.2 8.2,18.2 5.4,10.2" fill="#fbbf24"/><polygon points="12,4.8 15.2,10.2 12,18.2 8.8,10.2" fill="#fde68a"/><polygon points="12,11.2 16.2,14.8 14.4,18.2 9.6,18.2 7.8,14.8" fill="#ea580c"/>`;
    case 'conch':
      return `${enamelTile('#0055a5')}<circle cx="12" cy="12" r="6.4" fill="#ffffff"/><path d="M12 7.2 A4.8 4.8 0 1 1 7.6 14 A3.2 3.2 0 1 1 13.8 12.2 A1.8 1.8 0 1 1 10.8 11.4" stroke="#0055a5" stroke-width="1.6" stroke-linecap="round" fill="none"/>`;
    case 'wanhua':
      return `${enamelTile('#0f4c81')}<polygon points="12,5 17.8,8.4 17.8,15.6 12,19 6.2,15.6 6.2,8.4" fill="none" stroke="#ffffff" stroke-width="1.8"/><circle cx="12" cy="12" r="2.6" fill="#38bdf8"/><circle cx="12" cy="5.4" r="1.3" fill="#fbbf24"/>`;
    case 'weixin':
      return `${enamelTile('#00897b')}<rect x="5" y="10.2" width="14" height="3.6" rx="1.6" fill="#ffffff"/><rect x="10.2" y="5" width="3.6" height="14" rx="1.6" fill="#ffffff"/><circle cx="12" cy="12" r="2.2" fill="#fbbf24"/>`;
    case 'mindray':
      return `${enamelTile('#c8102e')}<path d="M4.6 12.6 H8.2 L10.2 7.4 L13.4 16.6 L15.4 11.4 L16.8 12.6 H19.4" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
    case 'cr999':
      return `${enamelTile('#d91c24')}<rect x="5.4" y="5.4" width="13.2" height="13.2" rx="3" fill="#ffffff"/><rect x="10.4" y="7.4" width="3.2" height="9.2" rx="0.9" fill="#d91c24"/><rect x="7.4" y="10.4" width="9.2" height="3.2" rx="0.9" fill="#d91c24"/>`;
    case 'hikvision':
      return `${enamelTile('#1e293b')}<circle cx="12" cy="12" r="6.4" fill="#ffffff"/><circle cx="12" cy="12" r="3.6" fill="#1e293b"/><circle cx="12" cy="12" r="1.7" fill="#e60012"/><circle cx="15.8" cy="7.4" r="1.1" fill="#38bdf8"/>`;
    case 'focus_media':
      return `${enamelTile('#e60012')}<rect x="6.4" y="4.8" width="11.2" height="14.4" rx="2" fill="#ffffff"/><rect x="8" y="6.6" width="8" height="7.4" rx="1" fill="#1e293b"/><rect x="8.8" y="15.4" width="6.4" height="1.8" rx="0.8" fill="#f5b800"/>`;
    case 'phoenix_pub':
      return `${enamelTile('#c2410c')}<path d="M5.2 7.2 Q8.6 6 12 7.8 Q15.4 6 18.8 7.2 V17.2 Q15.4 16 12 17.8 Q8.6 16 5.2 17.2 Z" fill="#ffffff"/><rect x="11.4" y="7.4" width="1.2" height="10.2" fill="#c2410c"/><rect x="14.2" y="6.6" width="2" height="4.8" rx="0.5" fill="#fbbf24"/>`;
    case 'unicom':
      return `${enamelTile('#e60012')}<rect x="7.8" y="7.8" width="8.4" height="8.4" rx="2" transform="rotate(45 12 12)" fill="none" stroke="#ffffff" stroke-width="2"/><circle cx="12" cy="12" r="2.1" fill="#ffffff"/>`;
    case 'cnnp':
      return `${enamelTile('#0066b3')}<ellipse cx="12" cy="12" rx="6.6" ry="2.8" transform="rotate(30 12 12)" fill="none" stroke="#ffffff" stroke-width="1.4"/><ellipse cx="12" cy="12" rx="6.6" ry="2.8" transform="rotate(-30 12 12)" fill="none" stroke="#ffffff" stroke-width="1.4"/><circle cx="12" cy="12" r="2.2" fill="#fbbf24"/>`;
    case 'cgnp':
      return `${enamelTile('#0284c7')}<ellipse cx="12" cy="12" rx="6.6" ry="2.6" fill="none" stroke="#ffffff" stroke-width="1.4"/><ellipse cx="12" cy="12" rx="2.6" ry="6.6" fill="none" stroke="#ffffff" stroke-width="1.4"/><circle cx="12" cy="12" r="2.2" fill="#4ade80"/>`;
    case 'chuantou':
      return `${enamelTile('#0369a1')}<path d="M13 4.8 L8.4 12 H11.8 L10.8 17.4 L15.8 10.4 H12.4 Z" fill="#fbbf24"/><path d="M5 18.2 Q8.5 16.8 12 18.2 Q15.5 19.6 19 18.2" stroke="#7dd3fc" stroke-width="1.6" stroke-linecap="round" fill="none"/>`;
    case 'sf_holding':
      return `${enamelTile('#18181b')}<rect x="5.6" y="6.4" width="12.8" height="11.2" rx="2.2" fill="#ffffff"/><rect x="5.6" y="10.4" width="12.8" height="2.4" fill="#dc2626"/><rect x="10.6" y="6.4" width="2.8" height="4" fill="#18181b"/>`;
    case 'cosco_ship':
      return `${enamelTile('#003a70')}<rect x="6.4" y="6.2" width="5" height="3.8" rx="0.7" fill="#dc2626"/><rect x="12.2" y="6.2" width="5.4" height="3.8" rx="0.7" fill="#fbbf24"/><path d="M4.6 11 H19.4 L17.4 16.4 H6.6 Z" fill="#ffffff"/><path d="M5 18.6 Q8.5 17.4 12 18.6 Q15.5 19.8 19 18.6" stroke="#7dd3fc" stroke-width="1.5" stroke-linecap="round" fill="none"/>`;
    case 'yuegaosu':
      return `${enamelTile('#047857')}<path d="M8.6 5 H15.4 L18.6 19 H5.4 Z" fill="#1e293b"/><rect x="11.3" y="6.6" width="1.4" height="3" rx="0.5" fill="#fbbf24"/><rect x="11.3" y="11.4" width="1.4" height="3.2" rx="0.5" fill="#fbbf24"/><rect x="11.3" y="16" width="1.4" height="2" rx="0.5" fill="#fbbf24"/>`;
    case 'icbc':
      return `${enamelTile('#c8102e')}<circle cx="12" cy="12" r="6.4" fill="none" stroke="#ffffff" stroke-width="2"/><rect x="9.6" y="9.6" width="4.8" height="4.8" rx="0.8" fill="#ffffff"/>`;
    case 'ccb':
      return `${enamelTile('#003b8e')}<circle cx="12" cy="12" r="6.4" fill="none" stroke="#ffffff" stroke-width="2"/><rect x="9.8" y="9.8" width="4.4" height="4.4" rx="0.8" fill="#fbbf24"/>`;
    case 'cpic':
      return `${enamelTile('#004b93')}<path d="M12 4.8 L18 7.4 V12.4 C18 16 15.2 18.4 12 19.4 C8.8 18.4 6 16 6 12.4 V7.4 Z" fill="#ffffff"/><polygon points="12,8.4 13.1,10.8 15.6,11.1 13.8,12.8 14.3,15.2 12,13.9 9.7,15.2 10.2,12.8 8.4,11.1 10.9,10.8" fill="#f5b800"/>`;
    case 'gongniu':
      return `${enamelTile('#00875a')}<rect x="5.4" y="5.4" width="13.2" height="13.2" rx="2.8" fill="#ffffff"/><rect x="11.2" y="7.8" width="1.6" height="3.4" rx="0.6" fill="#1e293b"/><rect x="8.2" y="12.6" width="1.6" height="3.4" rx="0.6" transform="rotate(-24 9 14.3)" fill="#1e293b"/><rect x="14.2" y="12.6" width="1.6" height="3.4" rx="0.6" transform="rotate(24 15 14.3)" fill="#1e293b"/>`;
    default:
      return null;
  }
}

function getSectorSvgBody(sector: PixelCowSector): string {
  switch (sector) {
    case 'liquor':
      return `${enamelTile('#c8161d')}<rect x="10" y="4.2" width="4" height="2.4" rx="0.8" fill="#f3c14b"/><path d="M10 6.8 H14 L15.8 10 V18.2 Q15.8 19.6 14.4 19.6 H9.6 Q8.2 19.6 8.2 18.2 V10 Z" fill="#ffffff"/><rect x="9.2" y="11.2" width="5.6" height="4.4" rx="0.9" fill="#f3c14b"/>`;
    case 'dairy':
      return `${enamelTile('#0077c8')}<rect x="7.5" y="6.5" width="9" height="12.5" rx="1.5" fill="#ffffff"/><rect x="7.5" y="11.2" width="9" height="4" fill="#5bb83b"/>`;
    case 'finance':
      return `${enamelTile('#c8102e')}<path d="M5 10 L12 5.2 L19 10 Z" fill="#f2be35"/><rect x="6.8" y="11.2" width="2" height="5.8" rx="0.6" fill="#ffffff"/><rect x="11" y="11.2" width="2" height="5.8" rx="0.6" fill="#f2be35"/><rect x="15.2" y="11.2" width="2" height="5.8" rx="0.6" fill="#ffffff"/><rect x="5.2" y="17.6" width="13.6" height="1.8" rx="0.8" fill="#ffffff"/>`;
    case 'industry':
      return `${enamelTile('#0092d8')}<rect x="4.8" y="6.2" width="14.4" height="11.6" rx="2.2" fill="#ffffff"/><circle cx="10" cy="12" r="3.2" fill="#0092d8"/>`;
    case 'auto':
      return `${enamelTile('#0066b3')}<rect x="4.8" y="6.8" width="14.4" height="9.4" rx="2.2" fill="#ffffff"/><circle cx="8.6" cy="17.4" r="1.7" fill="#1e293b"/><circle cx="15.4" cy="17.4" r="1.7" fill="#1e293b"/>`;
    case 'utility':
      return `${enamelTile('#0068b7')}<path d="M13.2 4.6 L7.6 12.6 H11.6 L10.4 18.8 L16.4 10.6 H12.4 Z" fill="#fbbf24"/>`;
    case 'energy':
      return `${enamelTile('#ea580c')}<path d="M12 4.6 C12 4.6 17.2 10.4 17.2 14.2 A5.2 5.2 0 0 1 6.8 14.2 C6.8 10.4 12 4.6 12 4.6 Z" fill="#fbbf24"/>`;
    case 'pharma':
      return `${enamelTile('#007a5e')}<rect x="10.4" y="6" width="3.2" height="12" rx="1" fill="#ffffff"/><rect x="6" y="10.4" width="12" height="3.2" rx="1" fill="#ffffff"/>`;
    case 'transport':
      return `${enamelTile('#1b365d')}<path d="M4.8 11.4 H19.2 L17.2 16.8 H6.8 Z" fill="#ffffff"/><rect x="7" y="7" width="4.4" height="3.6" rx="0.7" fill="#f5b800"/><rect x="12.2" y="7" width="4.4" height="3.6" rx="0.7" fill="#e60012"/>`;
    case 'tech':
    default:
      return `${enamelTile('#0085d0')}<path d="M12 9.4 L8.8 19 H15.2 Z" fill="#ffffff"/><circle cx="12" cy="8.2" r="2" fill="#8cc63f"/>`;
  }
}

/**
 * 30 家 A 股现金牛专属品牌色珐琅徽标（使用 <Image> + SVG Data URI，完整兼容微信小程序与 H5）
 */
export const PixelCowIcon: React.FC<PixelCowIconProps> = ({
  companyId,
  sector,
  size = 22,
  className = '',
}) => {
  const body = getCompanySvgBody(companyId) ?? getSectorSvgBody(sector);
  const src = svgToDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">${body}</svg>`
  );

  return (
    <Image
      src={src}
      mode='scaleToFill'
      className={`product-badge-svg ${className}`.trim()}
      style={{ width: `${size}PX`, height: `${size}PX`, display: 'block', flexShrink: 0 }}
    />
  );
};
