import React, { useEffect, useState } from 'react';
import { Image } from '@tarojs/components';
import type { CompanyId, PhysicalType } from '@/domain/types';
import { API_BASE } from '@/platform/request';
import { svgToDataUri } from '@/platform/svgDataUri';

type PixelCowSector =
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

interface PixelCowIconProps {
  companyId?: CompanyId;
  sector: PixelCowSector;
  size?: number;
  className?: string;
}

/**
 * 21 家核心 A 股现金牛 64×64 套色木刻/铜版雕刻风徽标
 * 线条工艺对齐 oaktree-seed-emblem.png（粗炭墨描边 #1a1d1b + 木刻排线阴影）
 * 造型与色彩严格还原各家真实代表产品形态或官方 Logo
 */
function getCompanyWoodcutBody(companyId?: CompanyId): string | null {
  switch (companyId) {
    case 'moutai':
      // 贵州茅台：飞天茅台敦实圆柱乳白瓷瓶 + 茅台红盖双飘带 + 经典金白红斜标
      return [
        `<path d="M37 15 C44 16 50 21 53 28 L48 29 C45 24 41 20 36 19 Z" fill="#c8161d" stroke="#1a1d1b" stroke-width="1.8" stroke-linejoin="round"/>`,
        `<path d="M36 17 C41 20 45 25 47 32 L43 32 C41 27 38 22 35 20 Z" fill="#a81016" stroke="#1a1d1b" stroke-width="1.6" stroke-linejoin="round"/>`,
        `<path d="M26 16 H38 V19.5 C42.8 20.5 46 23.8 46 28.5 V53 C46 55.2 44.2 56.5 41.5 56.5 H22.5 C19.8 56.5 18 55.2 18 53 V28.5 C18 23.8 21.2 20.5 26 19.5 Z" fill="#faf8f2" stroke="#1a1d1b" stroke-width="2.2" stroke-linejoin="round"/>`,
        `<path d="M38.5 20.2 C42.8 21.4 45 24.4 45 28.5 V53 C45 54.6 43.6 55.5 41.5 55.5 H38.5 Z" fill="#e6dfd1"/>`,
        `<path d="M40.5 25 H44 M40.5 28 H44 M40.5 46 H44 M40.5 49 H44" stroke="#999080" stroke-width="1" stroke-linecap="round"/>`,
        `<path d="M21.5 27.5 V50" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>`,
        `<circle cx="24.5" cy="27.5" r="2.2" fill="#c8161d" stroke="#e5b53a" stroke-width="1"/>`,
        `<path d="M18.8 39 L45.2 28.5 V42.5 L18.8 51.5 Z" fill="#e5b53a" stroke="#1a1d1b" stroke-width="1.6" stroke-linejoin="round"/>`,
        `<path d="M18.8 42.5 L45.2 32 V37.2 L18.8 47 Z" fill="#faf8f2" stroke="#1a1d1b" stroke-width="1.2" stroke-linejoin="round"/>`,
        `<path d="M22.5 43.2 L41.5 35.8" stroke="#1a1d1b" stroke-width="1.6" stroke-linecap="round"/>`,
        `<path d="M18.8 46.8 L45.2 37 V42.2 L18.8 51.5 Z" fill="#c8161d" stroke="#1a1d1b" stroke-width="1.3" stroke-linejoin="round"/>`,
        `<path d="M18.5 52.2 H45.5 V53.4 C45.5 55 44 56.2 41.5 56.2 H22.5 C20 56.2 18.5 55 18.5 53.4 Z" fill="#1f2326" stroke="#1a1d1b" stroke-width="1.5"/>`,
        `<rect x="25.5" y="7" width="13" height="9" rx="2" fill="#c8161d" stroke="#1a1d1b" stroke-width="2.1"/>`,
        `<path d="M29 8 V15 M32 8 V15 M35 8 V15" stroke="#8c0d12" stroke-width="1.1"/>`,
        `<path d="M24.8 16 H39.2" stroke="#e5b53a" stroke-width="1.7" stroke-linecap="round"/>`,
      ].join('');

    case 'wuliangye':
      // 五粮液：经典鼓形多棱水晶瓶（上鼓下收流畅轮廓 + 金顶红颈环 + 金边正红主标 + 厚透明水晶底）
      return [
        `<path d="M26 18 H38 C45.5 20 50.5 25.5 49.5 32.5 C48.8 37.5 44.5 41.5 42.5 46 L42 52.5 C41.8 55 39.8 56.8 37 56.8 H27 C24.2 56.8 22.2 55 22 52.5 L21.5 46 C19.5 41.5 15.2 37.5 14.5 32.5 C13.5 25.5 18.5 20 26 18 Z" fill="#f8fafc" stroke="#1a1d1b" stroke-width="2.2" stroke-linejoin="round"/>`,
        `<path d="M32 18 H38 C45.5 20 50.5 25.5 49.5 32.5 C48.8 37.5 44.5 41.5 42.5 46 L42 52.5 C41.8 55 39.8 56.8 37 56.8 H32 Z" fill="#dbe6f0"/>`,
        `<path d="M26.5 18.5 C22 22.5 20.5 27.5 21.5 33.5 C22.5 38.5 24.5 42.5 25.5 46.5 L26 55.5 M37.5 18.5 C42 22.5 43.5 27.5 42.5 33.5 C41.5 38.5 39.5 42.5 38.5 46.5 L38 55.5" stroke="#64748b" stroke-width="1.2" fill="none" opacity="0.72"/>`,
        `<path d="M18.5 27.5 C17.5 31 18.2 34.8 20.2 38" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" fill="none"/>`,
        `<path d="M22.2 50.5 H41.8 L41.5 53 C41.2 54.8 39.6 56 37 56 H27 C24.4 56 22.8 54.8 22.5 53 Z" fill="#cbd5e1" stroke="#1a1d1b" stroke-width="1.3"/>`,
        `<line x1="25" y1="53" x2="39" y2="53" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" opacity="0.8"/>`,
        `<path d="M22.5 26.5 H41.5 L39.8 40.2 Q32 43.2 24.2 40.2 Z" fill="#d4141e" stroke="#1a1d1b" stroke-width="1.8" stroke-linejoin="round"/>`,
        `<path d="M24.8 28.5 H39.2 L38 38.5 Q32 41 26 38.5 Z" fill="none" stroke="#f5c43d" stroke-width="1.4" stroke-linejoin="round"/>`,
        `<circle cx="32" cy="34" r="3.6" fill="#f5c43d" stroke="#1a1d1b" stroke-width="1.1"/>`,
        `<circle cx="32" cy="34" r="1.4" fill="#d4141e"/>`,
        `<path d="M26 15.5 V10.5 C26 7.8 28.4 6.5 32 6.5 C35.6 6.5 38 7.8 38 10.5 V15.5 Z" fill="#f5c43d" stroke="#1a1d1b" stroke-width="2.1" stroke-linejoin="round"/>`,
        `<path d="M29.2 8 V14.5 M32 7.5 V14.5 M34.8 8 V14.5" stroke="#b38214" stroke-width="1.1"/>`,
        `<rect x="24.8" y="15" width="14.4" height="3.6" rx="1.2" fill="#d4141e" stroke="#1a1d1b" stroke-width="1.5"/>`,
        `<line x1="26.5" y1="16.8" x2="37.5" y2="16.8" stroke="#f5c43d" stroke-width="1" stroke-linecap="round"/>`,
      ].join('');

    case 'yili':
      // 伊利股份：经典伊利纯牛奶屋顶利乐盒（伊利蓝顶 + 乳白盒身 + 草原绿带 + 伊利红徽点）
      return [
        // 屋顶盒顶部折脊 + 立体盒身
        `<path d="M21 10 H43 L49 21 V53 C49 55 47.4 56.5 45.2 56.5 H18.8 C16.6 56.5 15 55 15 53 V21 Z" fill="#ffffff" stroke="#1a1d1b" stroke-width="2.2" stroke-linejoin="round"/>`,
        // 顶部蓝封口与屋顶斜面 (#0077c8)
        `<path d="M21 10 H43 L49 21 H15 Z" fill="#0077c8" stroke="#1a1d1b" stroke-width="2" stroke-linejoin="round"/>`,
        `<rect x="22" y="7" width="20" height="4" rx="1.2" fill="#38bdf8" stroke="#1a1d1b" stroke-width="1.8"/>`,
        // 右侧面立体折面阴影
        `<path d="M39 21 H48 V53 C48 54.6 46.8 55.6 45 55.6 H39 Z" fill="#e2ecf5"/>`,
        `<line x1="39" y1="21" x2="39" y2="56" stroke="#1a1d1b" stroke-width="1.4"/>`,
        // 中腰草原翠绿波浪带 (#5bb83b) + 伊利蓝弧线
        `<path d="M15.8 33 Q27.5 29.5 39 33.5 V45.5 Q27.5 42 15.8 45.5 Z" fill="#5bb83b" stroke="#1a1d1b" stroke-width="1.6" stroke-linejoin="round"/>`,
        `<path d="M39 33.5 L48.2 31.8 V43.8 L39 45.5 Z" fill="#419428" stroke="#1a1d1b" stroke-width="1.4" stroke-linejoin="round"/>`,
        // 正中标志性伊利红丝带/圆标 (#e60012)
        `<circle cx="27.5" cy="39" r="4.6" fill="#e60012" stroke="#1a1d1b" stroke-width="1.6"/>`,
        `<path d="M25.2 39 Q27.5 36.8 29.8 39" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>`,
        // 木刻排线细节
        `<path d="M41.5 25 H46 M41.5 28 H46 M41.5 48 H46 M41.5 51 H46" stroke="#7c96b0" stroke-width="1" stroke-linecap="round"/>`,
      ].join('');

    case 'cmb':
      // 招商银行：纯粹金葵花（无外圆底、无绿叶，12 瓣金黄花瓣 + 招行红/白/金花盘，严密适配 56×56 裁切框）
      return [
        // 外层 6 瓣暖金花瓣
        `<g fill="#f59e0b" stroke="#1a1d1b" stroke-width="1.7" stroke-linejoin="round">`,
        `<ellipse cx="32" cy="16.2" rx="4.4" ry="8.4" transform="rotate(30 32 32)"/>`,
        `<ellipse cx="32" cy="16.2" rx="4.4" ry="8.4" transform="rotate(90 32 32)"/>`,
        `<ellipse cx="32" cy="16.2" rx="4.4" ry="8.4" transform="rotate(150 32 32)"/>`,
        `<ellipse cx="32" cy="16.2" rx="4.4" ry="8.4" transform="rotate(210 32 32)"/>`,
        `<ellipse cx="32" cy="16.2" rx="4.4" ry="8.4" transform="rotate(270 32 32)"/>`,
        `<ellipse cx="32" cy="16.2" rx="4.4" ry="8.4" transform="rotate(330 32 32)"/>`,
        `</g>`,
        // 前层 6 瓣亮金花瓣
        `<g fill="#fcd34d" stroke="#1a1d1b" stroke-width="1.7" stroke-linejoin="round">`,
        `<ellipse cx="32" cy="15.6" rx="4.6" ry="8.8"/>`,
        `<ellipse cx="32" cy="15.6" rx="4.6" ry="8.8" transform="rotate(60 32 32)"/>`,
        `<ellipse cx="32" cy="15.6" rx="4.6" ry="8.8" transform="rotate(120 32 32)"/>`,
        `<ellipse cx="32" cy="15.6" rx="4.6" ry="8.8" transform="rotate(180 32 32)"/>`,
        `<ellipse cx="32" cy="15.6" rx="4.6" ry="8.8" transform="rotate(240 32 32)"/>`,
        `<ellipse cx="32" cy="15.6" rx="4.6" ry="8.8" transform="rotate(300 32 32)"/>`,
        `</g>`,
        // 中心：招行红花盘 (#c8102e) + 纯白内环 + 金心
        `<circle cx="32" cy="32" r="10.8" fill="#c8102e" stroke="#1a1d1b" stroke-width="2"/>`,
        `<circle cx="32" cy="32" r="7.6" fill="none" stroke="#ffffff" stroke-width="1.9"/>`,
        `<circle cx="32" cy="32" r="3.9" fill="#fbbf24"/>`,
        `<circle cx="32" cy="32" r="1.7" fill="#c8102e"/>`,
      ].join('');

    case 'abc':
      // 农业银行：官方农行翡翠绿圆章 (#009174) + 标志性白色「麦穗环抱古钱方孔」结构
      return [
        `<circle cx="32" cy="32" r="24" fill="#009174" stroke="#1a1d1b" stroke-width="2.2"/>`,
        `<circle cx="32" cy="32" r="20.2" fill="none" stroke="#005c49" stroke-width="1.2" stroke-dasharray="3 2"/>`,
        // 左右对称白色麦穗环抱外弧
        `<path d="M26 14 C16.5 17 13 24.5 13 32 C13 40 17.5 46.5 26 49.5" fill="none" stroke="#ffffff" stroke-width="3.8" stroke-linecap="round"/>`,
        `<path d="M38 14 C47.5 17 51 24.5 51 32 C51 40 46.5 46.5 38 49.5" fill="none" stroke="#ffffff" stroke-width="3.8" stroke-linecap="round"/>`,
        // 麦穗斜刻纹（呼应农行麦穗意象）
        `<path d="M16 24 L20 27 M14.5 32 L19.5 32 M16 40 L20 37 M48 24 L44 27 M49.5 32 L44.5 32 M48 40 L44 37" stroke="#f2be35" stroke-width="1.8" stroke-linecap="round"/>`,
        // 居中标志性「田/古钱」方孔几何体
        `<rect x="24" y="24" width="16" height="16" rx="2" fill="#ffffff" stroke="#1a1d1b" stroke-width="1.8"/>`,
        `<rect x="28.5" y="28.5" width="7" height="7" rx="0.8" fill="#009174" stroke="#1a1d1b" stroke-width="1.4"/>`,
        `<line x1="32" y1="14" x2="32" y2="24" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round"/>`,
        `<line x1="32" y1="40" x2="32" y2="50" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round"/>`,
      ].join('');

    case 'pingan':
      // 中国平安：官方平安橙 (#ea5504) + 平安绿 (#008c45) 双色守护盾牌徽标
      return [
        // 经典盾牌轮廓（平安橙主底）
        `<path d="M32 7 L53 14.5 V32.5 C53 44.5 44 52.5 32 57 C20 52.5 11 44.5 11 32.5 V14.5 Z" fill="#ea5504" stroke="#1a1d1b" stroke-width="2.2" stroke-linejoin="round"/>`,
        // 右侧平安绿双色分割面
        `<path d="M32 8.2 L51.8 15.2 V32.5 C51.8 43.8 43.3 51.3 32 55.8 Z" fill="#008c45"/>`,
        `<line x1="32" y1="8" x2="32" y2="56" stroke="#1a1d1b" stroke-width="1.4"/>`,
        // 内盾白框与守护十字/平安结
        `<path d="M32 14 L46 19.2 V32 C46 40.5 39.8 46.5 32 49.8 C24.2 46.5 18 40.5 18 32 V19.2 Z" fill="#ffffff" stroke="#1a1d1b" stroke-width="1.8" stroke-linejoin="round"/>`,
        `<rect x="29" y="22" width="6" height="19" rx="1.6" fill="#008c45" stroke="#1a1d1b" stroke-width="1.5"/>`,
        `<rect x="22.5" y="28.5" width="19" height="6" rx="1.6" fill="#ea5504" stroke="#1a1d1b" stroke-width="1.5"/>`,
      ].join('');

    case 'midea':
      // 美的集团：经典空调室外机（乳白机壳 + 左侧美的蓝风扇 + 右侧超大醒目美的蓝 #0092d8 标牌）
      return [
        // 底部一对减震支脚
        `<rect x="13" y="49" width="8" height="4.5" rx="1.4" fill="#334155" stroke="#1a1d1b" stroke-width="1.8"/>`,
        `<rect x="43" y="49" width="8" height="4.5" rx="1.4" fill="#334155" stroke="#1a1d1b" stroke-width="1.8"/>`,
        // 空调外机方正机壳
        `<rect x="7" y="14" width="50" height="36" rx="5.5" fill="#f8fafc" stroke="#1a1d1b" stroke-width="2.2"/>`,
        `<path d="M12.5 14 H51.5 C54.5 14 57 16.5 57 19.5 V20 H7 V19.5 C7 16.5 9.5 14 12.5 14 Z" fill="#e2e8f0" stroke="#1a1d1b" stroke-width="1.5"/>`,
        // 左侧圆风扇网罩
        `<circle cx="22.5" cy="35" r="11.5" fill="#1e293b" stroke="#1a1d1b" stroke-width="2"/>`,
        `<path d="M22.5 35 C20.2 28.5 22 24.5 26 25.8 C28.8 26.8 27 31.8 22.5 35 Z" fill="#0092d8"/>`,
        `<path d="M22.5 35 C29 33.2 32.5 36.5 30.2 40 C28.4 42.5 24.5 39.5 22.5 35 Z" fill="#38bdf8"/>`,
        `<path d="M22.5 35 C17.8 39.2 13.4 38.2 13.8 34 C14.2 31 18.6 31.8 22.5 35 Z" fill="#0092d8"/>`,
        `<circle cx="22.5" cy="35" r="7.5" fill="none" stroke="#94a3b8" stroke-width="1" opacity="0.65"/>`,
        `<circle cx="22.5" cy="35" r="2.8" fill="#ffffff" stroke="#1a1d1b" stroke-width="1.3"/>`,
        // 右侧超大醒目美的蓝标牌 (#0092d8) + 运行绿灯
        `<rect x="37.5" y="22.5" width="17" height="14" rx="2.8" fill="#0092d8" stroke="#1a1d1b" stroke-width="1.6"/>`,
        `<path d="M40.5 31.5 C41.5 27.2 43.2 26.2 44.8 29 C46.4 26.2 48.2 26.2 49.5 29 C50.5 31 51.5 31.5 52.2 30.5" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
        `<circle cx="52.2" cy="43" r="1.8" fill="#22c55e" stroke="#1a1d1b" stroke-width="1"/>`,
      ].join('');

    case 'gree':
      // 格力电器：真实壁挂式格力空调造型（流线白机身 + 格力蓝 #005bac 顶饰条与导风口 + 清爽冷风波纹）
      return [
        // 壁挂空调流线白机身
        `<rect x="7" y="13" width="50" height="23" rx="6" fill="#ffffff" stroke="#1a1d1b" stroke-width="2.2"/>`,
        // 格力蓝标志性上饰条 (#005bac)
        `<path d="M13 13 H51 C54.3 13 57 15.7 57 19 V20.5 H7 V19 C7 15.7 9.7 13 13 13 Z" fill="#005bac" stroke="#1a1d1b" stroke-width="1.8"/>`,
        // 右上角经典数码温度显示窗
        `<rect x="43" y="23.5" width="9" height="4.5" rx="1.2" fill="#1e293b" stroke="#1a1d1b" stroke-width="1.2"/>`,
        `<circle cx="46" cy="25.8" r="1" fill="#38bdf8"/>`,
        `<circle cx="49.2" cy="25.8" r="1" fill="#22c55e"/>`,
        // 底部宽导风板出风口
        `<rect x="12" y="30" width="40" height="4.2" rx="1.8" fill="#005bac" stroke="#1a1d1b" stroke-width="1.5"/>`,
        // 三道清爽冷风气流（格力蓝 + 冰蓝）
        `<path d="M20 40 C19 44 21 47 19.5 51" fill="none" stroke="#005bac" stroke-width="3" stroke-linecap="round"/>`,
        `<path d="M32 40 C31 45 33 49 31.5 54" fill="none" stroke="#38bdf8" stroke-width="3.2" stroke-linecap="round"/>`,
        `<path d="M44 40 C43 44 45 47 43.5 51" fill="none" stroke="#005bac" stroke-width="3" stroke-linecap="round"/>`,
        `<path d="M20 40 C19 44 21 47 19.5 51 M32 40 C31 45 33 49 31.5 54 M44 40 C43 44 45 47 43.5 51" fill="none" stroke="#1a1d1b" stroke-width="1" stroke-linecap="round" opacity="0.35"/>`,
      ].join('');

    case 'haier':
      // 海尔智家：真实海尔滚筒洗衣机造型（白机身 + 海尔深蓝 #004ea2 操控面板与大滚筒门圈 + 清水波）
      return [
        // 洗衣机方正白机身
        `<rect x="12" y="8" width="40" height="48" rx="5.5" fill="#ffffff" stroke="#1a1d1b" stroke-width="2.2"/>`,
        // 顶部海尔深蓝操控面板 (#004ea2)
        `<path d="M17.5 8 H46.5 C49.5 8 52 10.5 52 13.5 V19 H12 V13.5 C12 10.5 14.5 8 17.5 8 Z" fill="#004ea2" stroke="#1a1d1b" stroke-width="2"/>`,
        // 左侧洗涤剂盒线 + 右侧红蓝旋钮指示灯
        `<rect x="16" y="11.5" width="11" height="4" rx="1.2" fill="#dbeafe" stroke="#1a1d1b" stroke-width="1.2"/>`,
        `<circle cx="38.5" cy="13.5" r="2.1" fill="#e60012" stroke="#1a1d1b" stroke-width="1.1"/>`,
        `<circle cx="45.5" cy="13.5" r="2.4" fill="#ffffff" stroke="#1a1d1b" stroke-width="1.2"/>`,
        // 居中标志性大滚筒视窗
        `<circle cx="32" cy="37" r="13.5" fill="#004ea2" stroke="#1a1d1b" stroke-width="2.1"/>`,
        `<circle cx="32" cy="37" r="9.4" fill="#e0f2fe" stroke="#1a1d1b" stroke-width="1.6"/>`,
        // 视窗内动感洁净水波
        `<path d="M23.2 38.5 Q27.5 34.5 32 38.5 Q36.5 42.5 40.8 38.5 A9 9 0 0 1 23.2 38.5 Z" fill="#38bdf8" stroke="#004ea2" stroke-width="1.1"/>`,
        `<path d="M26.5 32.2 A6.2 6.2 0 0 1 33 30.2" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>`,
      ].join('');

    case 'fuyao':
      // 福耀玻璃：真实汽车前挡风玻璃轮廓（福耀蓝 #00468c 胶条边框 + 清透天蓝弧形玻璃 + 锐利斜反光 + 雨刮）
      return [
        // 汽车曲面梯形前挡风玻璃外框（福耀蓝 #00468c）
        `<path d="M15 16 Q32 12 49 16 L56 46 Q32 50 8 46 Z" fill="#00468c" stroke="#1a1d1b" stroke-width="2.2" stroke-linejoin="round"/>`,
        // 内层清透汽车玻璃面
        `<path d="M18 19.5 Q32 16 46 19.5 L51.8 43 Q32 46.2 12.2 43 Z" fill="#bae6fd" stroke="#1a1d1b" stroke-width="1.6" stroke-linejoin="round"/>`,
        // 经典斜向玻璃镜面高光带
        `<path d="M22.5 19 L28.5 18.2 L21.5 43.8 L15.5 43 Z" fill="#ffffff" opacity="0.9"/>`,
        `<path d="M33 18.2 L36.8 18.5 L30.2 44.2 L26.5 44 Z" fill="#ffffff" opacity="0.6"/>`,
        // 底部标志性双雨刮器轮廓
        `<path d="M22 44 L34 36.5 M38 44 L48 37.5" stroke="#1a1d1b" stroke-width="2" stroke-linecap="round"/>`,
        `<circle cx="22" cy="44" r="1.8" fill="#1a1d1b"/>`,
        `<circle cx="38" cy="44" r="1.8" fill="#1a1d1b"/>`,
      ].join('');

    case 'cypc':
      // 长江电力：高辨识度斜视角三峡大坝（高水位蓄水库 + 粗线条混凝土斜坡大坝 + 宽幅雪白泄洪瀑布 + 奔涌长江浪）
      return [
        // 1. 左侧高位蓄水江面（清亮江蓝）
        `<path d="M8 20 H30 V42 H8 Z" fill="#38bdf8" stroke="#1a1d1b" stroke-width="2" stroke-linejoin="round"/>`,
        `<path d="M11 26 H25" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.85"/>`,
        // 2. 标志性斜坡混凝土大坝墙体（从左上向右下稳固倾斜）
        `<path d="M22 14 H36 L48 46 H22 Z" fill="#f1f5f9" stroke="#1a1d1b" stroke-width="2.3" stroke-linejoin="round"/>`,
        `<path d="M22 14 H36 V19.5 H22 Z" fill="#cbd5e1" stroke="#1a1d1b" stroke-width="1.8"/>`,
        `<line x1="27" y1="20" x2="32" y2="45" stroke="#94a3b8" stroke-width="1.6"/>`,
        // 3. 宽幅醒目的泄洪大瀑布（从坝顶闸口奔涌倾泻而下）
        `<path d="M31 20 H37 C43 24 47 33 49 45 H38 C37 35 34 26 31 20 Z" fill="#ffffff" stroke="#0284c7" stroke-width="2" stroke-linejoin="round"/>`,
        `<path d="M35 23 C39 28 42 35 43.5 43" fill="none" stroke="#7dd3fc" stroke-width="2.2" stroke-linecap="round"/>`,
        // 4. 底部奔腾长江江面与翻卷白浪
        `<path d="M7 44 Q16 39 25 44 Q34 49 43 44 Q51 40 57 44 V53 C57 55 55 56.5 52.5 56.5 H11.5 C9 56.5 7 55 7 53 Z" fill="#0068b7" stroke="#1a1d1b" stroke-width="2.2" stroke-linejoin="round"/>`,
        `<path d="M11 49 Q20 45.5 29 49 Q38 52.5 47 49 Q52 47 55 48.5" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>`,
      ].join('');

    case 'shenhua':
      // 中国神华：真实运煤专列矿斗车（乌黑亮煤堆 + 神华正红 #d81e27 钢车斗 + 双铁轮）
      return [
        // 满载棱角分明的优质乌金煤山 (#1e293b + 金色高光面)
        `<path d="M14 27 L21 15 L29 19 L36 13 L45 18 L50 27 Z" fill="#1e293b" stroke="#1a1d1b" stroke-width="2.1" stroke-linejoin="round"/>`,
        `<path d="M21 15 L26 24 L29 19 Z M36 13 L39 24 L45 18 Z" fill="#f5b82e"/>`,
        `<path d="M29 19 L34 25 L36 13 Z" fill="#475569"/>`,
        // 神华正红梯形重载矿斗车厢 (#d81e27)
        `<path d="M10 26.5 H54 L49 43.5 H15 Z" fill="#d81e27" stroke="#1a1d1b" stroke-width="2.2" stroke-linejoin="round"/>`,
        // 车厢加强钢肋与金边条
        `<rect x="10" y="26.5" width="44" height="4" rx="1" fill="#f5b82e" stroke="#1a1d1b" stroke-width="1.6"/>`,
        `<path d="M23 30.5 V43.5 M32 30.5 V43.5 M41 30.5 V43.5" stroke="#8c1016" stroke-width="1.8"/>`,
        // 双钢铁车轮 + 轨道底线
        `<circle cx="22" cy="49" r="5" fill="#e2e8f0" stroke="#1a1d1b" stroke-width="2.1"/>`,
        `<circle cx="22" cy="49" r="2" fill="#1a1d1b"/>`,
        `<circle cx="42" cy="49" r="5" fill="#e2e8f0" stroke="#1a1d1b" stroke-width="2.1"/>`,
        `<circle cx="42" cy="49" r="2" fill="#1a1d1b"/>`,
        `<line x1="10" y1="55" x2="54" y2="55" stroke="#1a1d1b" stroke-width="2.2" stroke-linecap="round"/>`,
      ].join('');

    case 'cnooc':
      // 中国海油：真实海上石油钻井平台（亮黄井架 + 红火炬 + 白甲板 + 海油深蓝海浪 #004b93）
      return [
        `<defs><clipPath id="cnooc-c"><circle cx="32" cy="32" r="23"/></clipPath></defs>`,
        `<circle cx="32" cy="32" r="24" fill="#004b93"/>`,
        `<g clip-path="url(#cnooc-c)">`,
        // 高耸亮黄钢桁架钻井塔 (#f5b82e)
        `<path d="M32 11 L24.5 34 H39.5 Z" fill="#f5b82e" stroke="#1a1d1b" stroke-width="2" stroke-linejoin="round"/>`,
        `<path d="M27.5 24 H36.5 M26 29 H38 M29 19 L35 29 M35 19 L29 29" stroke="#1a1d1b" stroke-width="1.3"/>`,
        // 塔顶海油红火焰信标 (#e60012)
        `<circle cx="32" cy="11.5" r="3" fill="#e60012" stroke="#1a1d1b" stroke-width="1.5"/>`,
        // 白色海上钻井甲板 + 钢桩支撑腿
        `<rect x="14" y="33.5" width="36" height="6.5" rx="1.8" fill="#ffffff" stroke="#1a1d1b" stroke-width="2"/>`,
        `<rect x="20" y="40" width="4.5" height="9" fill="#cbd5e1" stroke="#1a1d1b" stroke-width="1.5"/>`,
        `<rect x="39.5" y="40" width="4.5" height="9" fill="#cbd5e1" stroke="#1a1d1b" stroke-width="1.5"/>`,
        // 蔚蓝海浪
        `<path d="M10 47 Q18 43.5 26 47 Q32 50 38 47 Q46 43.5 54 47" fill="none" stroke="#7dd3fc" stroke-width="2.6" stroke-linecap="round"/>`,
        `</g>`,
        `<circle cx="32" cy="32" r="24" fill="none" stroke="#1a1d1b" stroke-width="2.2"/>`,
      ].join('');

    case 'petrochina':
      // 中国石油：精准还原官方「宝石花」十瓣红黄 Logo (#e60012 + #f7c600)
      return [
        // 底部红色托基
        `<path d="M20 49 Q32 56 44 49 L41 44 H23 Z" fill="#e60012" stroke="#1a1d1b" stroke-width="2" stroke-linejoin="round"/>`,
        // 外圈 10 瓣中石油正红花瓣
        `<g stroke="#1a1d1b" stroke-width="1.8" stroke-linejoin="round">`,
        ...[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map(
          (deg) =>
            `<path d="M32 7 C36.2 12 36.8 18 32 23 C27.2 18 27.8 12 32 7 Z" fill="#e60012" transform="rotate(${deg} 32 30)"/>`
        ),
        `</g>`,
        // 内圈明亮中石油黄花芯 (#f7c600)
        `<circle cx="32" cy="30" r="12.5" fill="#f7c600" stroke="#1a1d1b" stroke-width="2"/>`,
        // 中心旭日红芯
        `<circle cx="32" cy="30" r="6" fill="#e60012" stroke="#1a1d1b" stroke-width="1.6"/>`,
        `<circle cx="32" cy="30" r="2.2" fill="#ffffff"/>`,
      ].join('');

    case 'cmcc':
      // 中国移动：官方移动蓝 (#0085d0) + 移动绿 (#8cc63f) 交织双弧互联徽标
      return [
        `<circle cx="32" cy="32" r="24" fill="#0085d0" stroke="#1a1d1b" stroke-width="2.2"/>`,
        // 官方标志性交织「无限互联」双弧环（白弧 + 移动绿弧）
        `<path d="M16 36 C16 24 25 18 35 20 C42 21.5 47 26.5 48 33" fill="none" stroke="#1a1d1b" stroke-width="6.4" stroke-linecap="round"/>`,
        `<path d="M16 36 C16 24 25 18 35 20 C42 21.5 47 26.5 48 33" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>`,
        `<path d="M48 28 C48 40 39 46 29 44 C22 42.5 17 37.5 16 31" fill="none" stroke="#1a1d1b" stroke-width="6.4" stroke-linecap="round"/>`,
        `<path d="M48 28 C48 40 39 46 29 44 C22 42.5 17 37.5 16 31" fill="none" stroke="#8cc63f" stroke-width="4" stroke-linecap="round"/>`,
        // 中央信号节点
        `<circle cx="32" cy="32" r="4.8" fill="#ffffff" stroke="#1a1d1b" stroke-width="1.9"/>`,
        `<circle cx="32" cy="32" r="2" fill="#8cc63f"/>`,
      ].join('');

    case 'ctcc':
      // 中国电信：精准还原官方「双 C 牛角交织」蓝橙徽标 (#005bac + #f37021)
      return [
        `<circle cx="32" cy="32" r="24" fill="#ffffff" stroke="#1a1d1b" stroke-width="2.2"/>`,
        `<circle cx="32" cy="32" r="20.5" fill="#eff6ff" stroke="#005bac" stroke-width="1.1" opacity="0.6"/>`,
        // 标志性电信蓝主弧（左下向右上方舒展的牛角 C 弧）
        `<path d="M44 18 C34 12 18 18 16 31 C14.5 41 22 49 34 48 C41 47.4 46 43.5 48 38" fill="none" stroke="#1a1d1b" stroke-width="7.2" stroke-linecap="round"/>`,
        `<path d="M44 18 C34 12 18 18 16 31 C14.5 41 22 49 34 48 C41 47.4 46 43.5 48 38" fill="none" stroke="#005bac" stroke-width="4.8" stroke-linecap="round"/>`,
        // 天翼橙交织副弧 (#f37021)
        `<path d="M24 27 C29 21 41 21 46 29 C49 34 46 41 39 43" fill="none" stroke="#1a1d1b" stroke-width="6.2" stroke-linecap="round"/>`,
        `<path d="M24 27 C29 21 41 21 46 29 C49 34 46 41 39 43" fill="none" stroke="#f37021" stroke-width="3.8" stroke-linecap="round"/>`,
      ].join('');

    case 'focus_media':
      // 分众传媒：真实城市电梯竖屏广告框（分众红 #e60012 外壳 + 高亮黑蓝屏 + 分众金黄 #f5b800 光条）
      return [
        // 竖屏广告机红色外框
        `<rect x="14" y="7" width="36" height="50" rx="5" fill="#e60012" stroke="#1a1d1b" stroke-width="2.2"/>`,
        // 顶部扬声器细孔
        `<line x1="27" y1="11.5" x2="37" y2="11.5" stroke="#1a1d1b" stroke-width="1.8" stroke-linecap="round"/>`,
        // 中央液晶竖屏黑框
        `<rect x="19" y="15.5" width="26" height="29" rx="2.2" fill="#1e293b" stroke="#1a1d1b" stroke-width="1.8"/>`,
        // 屏幕玻璃斜反光
        `<path d="M21 17 H29 L21 31 Z" fill="#ffffff" opacity="0.22"/>`,
        // 屏内醒目分众金黄播放三角/焦点框
        `<polygon points="28,24 39,30 28,36" fill="#f5b800" stroke="#1a1d1b" stroke-width="1.5" stroke-linejoin="round"/>`,
        // 底部经典黄灯条
        `<rect x="22" y="48.5" width="20" height="4.2" rx="1.6" fill="#f5b800" stroke="#1a1d1b" stroke-width="1.5"/>`,
      ].join('');

    case 'yunnan_baiyao':
      // 云南白药：经典百年国药白绿红徽章（白药深绿 #007a5e + 洁白底 + 醒目朱红医药十字 #c8102e）
      return [
        // 经典圆角八角/圆药盒徽章（白药绿外框）
        `<rect x="9" y="9" width="46" height="46" rx="11" fill="#007a5e" stroke="#1a1d1b" stroke-width="2.2"/>`,
        `<rect x="14" y="14" width="36" height="36" rx="7" fill="#ffffff" stroke="#1a1d1b" stroke-width="1.7"/>`,
        // 底部细金饰带
        `<rect x="14.8" y="43.5" width="34.4" height="5.5" rx="2" fill="#e5b53a" stroke="#1a1d1b" stroke-width="1.3"/>`,
        // 居中经典红十字（百年国药朱红 #c8102e）
        `<path d="M28 19 H36 V26 H43 V34 H36 V41 H28 V34 H21 V26 H28 Z" fill="#c8102e" stroke="#1a1d1b" stroke-width="1.8" stroke-linejoin="round"/>`,
        `<circle cx="32" cy="30" r="2.2" fill="#ffffff"/>`,
      ].join('');

    case 'mindray':
      // 迈瑞医疗：真实生命监护仪屏幕（迈瑞红 #c8102e 外框 + 深墨屏 + 心电 QRS 尖峰波形 + 红心脉冲）
      return [
        // 监护仪迈瑞红机身外框
        `<rect x="7" y="12" width="50" height="40" rx="6.5" fill="#c8102e" stroke="#1a1d1b" stroke-width="2.2"/>`,
        // 深墨绿医疗监护屏幕
        `<rect x="12" y="17" width="40" height="27" rx="3" fill="#122620" stroke="#1a1d1b" stroke-width="1.8"/>`,
        // 屏内细网格刻度线
        `<path d="M13 26 H51 M13 35 H51 M25 18 V43 M38 18 V43" stroke="#1f473b" stroke-width="1"/>`,
        // 经典心电图 QRS 波形（高对比亮白+翠绿）
        `<path d="M13.5 31 H21 L24.5 22 L29.5 39 L34 26 L37 31 H50.5" fill="none" stroke="#4ade80" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`,
        // 右上角脉冲小红点 + 底部指示钮
        `<circle cx="47" cy="21.5" r="2" fill="#ef4444"/>`,
        `<circle cx="20" cy="48" r="1.6" fill="#ffffff"/>`,
        `<circle cx="27" cy="48" r="1.6" fill="#ffffff"/>`,
        `<rect x="38" y="46.6" width="12" height="2.8" rx="1.2" fill="#ffffff"/>`,
      ].join('');

    case 'zijin':
      // 紫金矿业：紫金紫 (#6b21a8) 徽章底 + 立体多面体璀璨黄金矿石/金块 (#fbbf24 / #fde68a / #ea580c)
      return [
        `<circle cx="32" cy="32" r="24" fill="#6b21a8" stroke="#1a1d1b" stroke-width="2.2"/>`,
        `<circle cx="32" cy="32" r="20.4" fill="none" stroke="#fbbf24" stroke-width="1.1" opacity="0.55"/>`,
        // 立体多面黄金矿石/晶簇
        `<polygon points="32,12 49,25 42,48 22,48 15,25" fill="#fbbf24" stroke="#1a1d1b" stroke-width="2.1" stroke-linejoin="round"/>`,
        // 顶面与左侧亮金高光刻面
        `<polygon points="32,12 41,26 32,33 23,26" fill="#fde68a" stroke="#1a1d1b" stroke-width="1.5" stroke-linejoin="round"/>`,
        // 右下赤铜/暗金阴影刻面（呼应紫金铜金双龙头）
        `<polygon points="49,25 42,48 32,33 41,26" fill="#ea580c" stroke="#1a1d1b" stroke-width="1.5" stroke-linejoin="round"/>`,
        `<polygon points="22,48 42,48 32,33" fill="#d97706" stroke="#1a1d1b" stroke-width="1.5" stroke-linejoin="round"/>`,
        // 闪烁星芒高光
        `<path d="M22 18 V22 M20 20 H24" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>`,
      ].join('');

    case 'wanhua':
      // 万华化学：万华深海蓝 (#0f4c81) 圆章 + 精准化工苯环分子骨架 + 天蓝/亮金原子球
      return [
        `<circle cx="32" cy="32" r="24" fill="#0f4c81" stroke="#1a1d1b" stroke-width="2.2"/>`,
        // 精准六边形苯环骨架
        `<polygon points="32,14 47.5,23 47.5,41 32,50 16.5,41 16.5,23" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linejoin="round"/>`,
        // 苯环内部三条共轭双键
        `<line x1="32" y1="19" x2="43" y2="25.2" stroke="#7dd3fc" stroke-width="2" stroke-linecap="round"/>`,
        `<line x1="43" y1="38.5" x2="32" y2="44.8" stroke="#7dd3fc" stroke-width="2" stroke-linecap="round"/>`,
        `<line x1="21" y1="25.2" x2="21" y2="38.5" stroke="#7dd3fc" stroke-width="2" stroke-linecap="round"/>`,
        // 中心与顶点原子球
        `<circle cx="32" cy="32" r="5.2" fill="#38bdf8" stroke="#1a1d1b" stroke-width="1.8"/>`,
        `<circle cx="32" cy="14" r="3.4" fill="#fbbf24" stroke="#1a1d1b" stroke-width="1.6"/>`,
        `<circle cx="47.5" cy="41" r="3" fill="#38bdf8" stroke="#1a1d1b" stroke-width="1.5"/>`,
        `<circle cx="16.5" cy="41" r="3" fill="#38bdf8" stroke="#1a1d1b" stroke-width="1.5"/>`,
      ].join('');

    default:
      return null;
  }
}

/** 通用行业 64×64 木刻兜底图标（供未来新增公司使用） */
function getSectorWoodcutBody(sector: PixelCowSector): string {
  switch (sector) {
    case 'liquor':
      return getCompanyWoodcutBody('moutai')!;
    case 'dairy':
      return getCompanyWoodcutBody('yili')!;
    case 'finance':
      return getCompanyWoodcutBody('cmb')!;
    case 'industry':
      return getCompanyWoodcutBody('midea')!;
    case 'utility':
      return getCompanyWoodcutBody('cypc')!;
    case 'energy':
      return getCompanyWoodcutBody('shenhua')!;
    case 'pharma':
      return getCompanyWoodcutBody('yunnan_baiyao')!;
    case 'tech':
      return getCompanyWoodcutBody('cmcc')!;
    case 'auto':
      return getCompanyWoodcutBody('fuyao')!;
    case 'transport':
    default:
      return [
        `<circle cx="32" cy="32" r="24" fill="#1b365d" stroke="#1a1d1b" stroke-width="2.2"/>`,
        `<path d="M14 38 H50 L45 48 H19 Z" fill="#ffffff" stroke="#1a1d1b" stroke-width="2" stroke-linejoin="round"/>`,
        `<rect x="19" y="24" width="12" height="10" rx="1.6" fill="#f5b800" stroke="#1a1d1b" stroke-width="1.8"/>`,
        `<rect x="33" y="24" width="12" height="10" rx="1.6" fill="#e60012" stroke="#1a1d1b" stroke-width="1.8"/>`,
      ].join('');
  }
}

/**
 * 21 家核心 A 股现金牛专属 64×64 套色木刻徽标（内联 SVG Data URI），
 * 其余 428 家 4.0+ 现金牛优先加载本地后端提供的预生成 128×128 PNG 徽标（/api/v1/companies/logo?id=...），
 * 离线或加载失败时平滑回退至行业木刻徽标，零包体积开销，完整兼容微信小程序与 H5。
 */
const COMPANY_LOGO_PATH = '/api/v1/companies/logo';

export const PixelCowIcon: React.FC<PixelCowIconProps> = ({
  companyId,
  sector,
  size = 24,
  className = '',
}) => {
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    setLogoFailed(false);
  }, [companyId]);

  const coreBody = getCompanyWoodcutBody(companyId);
  let src: string;
  if (coreBody) {
    src = svgToDataUri(
      `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="4 4 56 56">${coreBody}</svg>`
    );
  } else if (companyId && !logoFailed) {
    src = `${API_BASE}${COMPANY_LOGO_PATH}?id=${encodeURIComponent(companyId)}`;
  } else {
    const fallbackBody = getSectorWoodcutBody(sector);
    src = svgToDataUri(
      `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="4 4 56 56">${fallbackBody}</svg>`
    );
  }

  return (
    <Image
      src={src}
      mode='scaleToFill'
      className={`product-badge-svg ${className}`.trim()}
      style={{ width: `${size}PX`, height: `${size}PX`, display: 'block', flexShrink: 0 }}
      onError={() => {
        if (!coreBody && !logoFailed) {
          setLogoFailed(true);
        }
      }}
    />
  );
};
