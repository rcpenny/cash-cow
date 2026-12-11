import type { CompanyId } from './types';

export type PostcardRarity = 'R' | 'SR' | 'SSR';

export interface PostcardTemplate {
  id: string;
  title: string;
  rarity: PostcardRarity;
  companies: CompanyId[]; // 1 家为单人明信片，2 家为跨公司串门合照
  location: string;
  stampText: string;
  bgGradient: string;
  emojiScene: string;
  message: string;
}

export interface CollectedPostcard {
  uid: string;
  templateId: string;
  receivedAt: string;
  isNew: boolean;
  charmUsed?: string;
}

export interface TripState {
  companyId: CompanyId;
  note: string;
  departedAt: string;
  charm?: string;
}

export interface LifeBill {
  id: string;
  title: string;
  emoji: string;
  annualAmount: number;
  paidAmount: number;
  paidByCompany?: CompanyId;
}

export interface TravelCharm {
  id: string;
  name: string;
  emoji: string;
  desc: string;
}

export const TRAVEL_CHARMS: TravelCharm[] = [
  { id: 'notebook', name: '草根调研本', emoji: '📒', desc: '更容易触发业务节气 SR 明信片' },
  { id: 'ticket', name: '跨城串门机票', emoji: '🎫', desc: '大幅提升双公仔串门 SSR 合照概率' },
  { id: 'amulet', name: '十年耐心护身符', emoji: '🧿', desc: '屏蔽噪音，稳稳带回惊喜纪念' },
];

// 演示参考每股价格（仅用于「奥马哈金库 · 复投养新牛」沙盘换算股数，非实时行情）
export const DEMO_REINVEST_PRICE: Record<CompanyId, number> = {
  moutai: 1520,
  wuliangye: 138,
  cmb: 38,
  midea: 72,
  cypc: 29,
  shenhua: 41,
  tencent: 385,
  yili: 28,
};

export const TRIP_NOTES: Record<CompanyId, string[]> = {
  moutai: [
    '去赤水河畔收红缨子高粱啦，晚点背着酒香回来～',
    '重阳下沙正忙，我去酒坊帮你盯一锅新基酒！',
  ],
  wuliangye: [
    '去宜宾明代老窖池看发酵啦，顺手多捎几缕浓香～',
    '三江口今天风好大，我去帮咱看看今年的新酒坛！',
  ],
  cmb: [
    '在深圳湾金库核对零售账本，替你守好钱袋子～',
    '去海岸边给高净值客户泡茶去了，回头带息差回来！',
  ],
  midea: [
    '今年夏天太热，我去顺德码头催一批空调货柜发货！',
    '去灯塔工厂巡检机械臂啦，马上回来汇报产能～',
  ],
  cypc: [
    '长江来水正好，我去三峡大坝看着涡轮机满发绿电！',
    '六库联调忙着呢，江水哗哗流就是现金流～',
  ],
  shenhua: [
    '坐着自有运煤专列巡线去啦，嘟嘟嘟！',
    '去鄂尔多斯矿区转一圈，看看咱的火车皮装满没～',
  ],
  tencent: [
    '在深圳滨海机房给视频号和云算力添砖加瓦中…',
    '去跟回购小组打了个招呼，回来你的持股比例又长大了！',
  ],
  yili: [
    '回呼伦贝尔大草原挑鲜奶去啦，风吹草低见现金牛～',
    '去牧场给奶牛伙伴们加餐，今年牛奶产量稳稳的！',
  ],
};

export const POSTCARD_CATALOG: PostcardTemplate[] = [
  {
    id: 'pc-moutai-chongyang',
    title: '赤水河 · 重阳下沙',
    rarity: 'SR',
    companies: ['moutai'],
    location: '贵州 · 茅台镇',
    stampText: '重阳限定',
    bgGradient: 'linear-gradient(135deg, #FEF3C7 0%, #FDE68A 48%, #FCA5A5 100%)',
    emojiScene: '🏔️🍶🌫️',
    message: '赤水河谷飘满红高粱的香味，今年的新酒已经入窖啦，安心等它慢慢变陈！',
  },
  {
    id: 'pc-wly-sanjiang',
    title: '宜宾 · 三江口晨雾',
    rarity: 'R',
    companies: ['wuliangye'],
    location: '四川 · 宜宾',
    stampText: '老窖邮戳',
    bgGradient: 'linear-gradient(135deg, #FFEDD5 0%, #FDBA74 52%, #FECACA 100%)',
    emojiScene: '🌊🌾🏺',
    message: '三江汇流的晨雾散开，明代老窖池依然稳稳开工，五谷杂粮正变成浓香现金流。',
  },
  {
    id: 'pc-cmb-sunset',
    title: '深圳湾 · 帆影金库',
    rarity: 'SR',
    companies: ['cmb'],
    location: '广东 · 深圳湾',
    stampText: '日进斗金',
    bgGradient: 'linear-gradient(135deg, #FEF9C3 0%, #FDE047 45%, #93C5FD 100%)',
    emojiScene: '⛵🌇🏦',
    message: '深圳湾的晚风很舒服，零售存款和贷款账本都齐齐整整，下次派息记得来盖红章！',
  },
  {
    id: 'pc-midea-summer',
    title: '顺德 · 三伏空调爆单',
    rarity: 'R',
    companies: ['midea'],
    location: '广东 · 顺德',
    stampText: '清风直达',
    bgGradient: 'linear-gradient(135deg, #E0F2FE 0%, #7DD3FC 50%, #A7F3D0 100%)',
    emojiScene: '🏭❄️🌬️',
    message: '三伏天刚到，灯塔工厂的产线一刻不停，一批批空调正发往世界各地！',
  },
  {
    id: 'pc-cypc-flood',
    title: '三峡 · 汛期绿电满发',
    rarity: 'SR',
    companies: ['cypc'],
    location: '湖北 · 宜昌',
    stampText: '绿电印钞',
    bgGradient: 'linear-gradient(135deg, #CCFBF1 0%, #5EEAD4 50%, #38BDF8 100%)',
    emojiScene: '🏞️⚡🌊',
    message: '上游来水丰沛，六库联调全功率发电！只要长江不断流，分红就源源不断。',
  },
  {
    id: 'pc-shenhua-train',
    title: '鄂尔多斯 · 专列鸣笛',
    rarity: 'R',
    companies: ['shenhua'],
    location: '内蒙古 · 鄂尔多斯',
    stampText: '专线直运',
    bgGradient: 'linear-gradient(135deg, #FEF3C7 0%, #F59E0B 45%, #94A3B8 100%)',
    emojiScene: '🚂⛰️✨',
    message: '自有运煤专列准点发车，煤电路港航闭环稳如泰山，周期波动完全不慌。',
  },
  {
    id: 'pc-tencent-cloud',
    title: '滨海 · 深夜云端极光',
    rarity: 'SR',
    companies: ['tencent'],
    location: '广东 · 深圳滨海',
    stampText: '回购增厚',
    bgGradient: 'linear-gradient(135deg, #DBEAFE 0%, #60A5FA 50%, #C084FC 100%)',
    emojiScene: '☁️💻✨',
    message: '今晚又顺手完成了一笔回购注销，你什么都不用做，持股比例又偷偷长高了一截！',
  },
  {
    id: 'pc-yili-grassland',
    title: '呼伦贝尔 · 风吹草低',
    rarity: 'R',
    companies: ['yili'],
    location: '内蒙古 · 呼伦贝尔',
    stampText: '鲜奶直邮',
    bgGradient: 'linear-gradient(135deg, #DCFCE7 0%, #86EFAC 55%, #BAE6FD 100%)',
    emojiScene: '🌿🐄🥛',
    message: '草原的清晨露水很甜，鲜奶冷链车已经出发，真·现金牛牧场向你报平安！',
  },
  // === 跨公司串门合照 SSR 隐藏款 ===
  {
    id: 'pc-ssr-moutai-cmb',
    title: 'SSR · 深圳湾品茶局',
    rarity: 'SSR',
    companies: ['moutai', 'cmb'],
    location: '跨公司串门 · 深圳湾',
    stampText: 'SSR 合照',
    bgGradient: 'linear-gradient(135deg, #FEE2E2 0%, #FDE68A 50%, #BFDBFE 100%)',
    emojiScene: '🍶🤝🏦',
    message: '酱香小牛飞来深圳湾串门啦！两家现金牛一边看海一边算账：今年联手给老板赚了不少真金白银！',
  },
  {
    id: 'pc-ssr-midea-moutai',
    title: 'SSR · 顺德冷链冰饮局',
    rarity: 'SSR',
    companies: ['midea', 'moutai'],
    location: '跨公司串门 · 顺德',
    stampText: 'SSR 合照',
    bgGradient: 'linear-gradient(135deg, #E0F2FE 0%, #FEF3C7 52%, #FECACA 100%)',
    emojiScene: '❄️🤝🍶',
    message: '清风小牛把恒温酒柜搬到了赤水河畔，两位实业大佬击掌庆祝：稳健制造 + 高端消费，绝配！',
  },
  {
    id: 'pc-ssr-yili-tencent',
    title: 'SSR · 草原云端视频连线',
    rarity: 'SSR',
    companies: ['yili', 'tencent'],
    location: '跨公司串门 · 呼伦贝尔',
    stampText: 'SSR 合照',
    bgGradient: 'linear-gradient(135deg, #DCFCE7 0%, #BAE6FD 52%, #DDD6FE 100%)',
    emojiScene: '🥛🤝☁️',
    message: '牧场小牛在草原上用微信和云端小牛视频连线，数字基建遇上刚需乳业，穿越牛熊超安心！',
  },
  {
    id: 'pc-ssr-cypc-shenhua',
    title: 'SSR · 绿电煤运南北联调',
    rarity: 'SSR',
    companies: ['cypc', 'shenhua'],
    location: '跨公司串门 · 三峡',
    stampText: 'SSR 合照',
    bgGradient: 'linear-gradient(135deg, #CCFBF1 0%, #FEF08A 52%, #CBD5E1 100%)',
    emojiScene: '⚡🤝🚂',
    message: '水电小牛和矿山小牛在长江边握手会师：水火互济、高股息护航，躺平收息的底气全在这儿！',
  },
];

export const DEFAULT_LIFE_BILLS: LifeBill[] = [
  { id: 'bill-coffee', title: '全年咖啡与鲜奶自由', emoji: '☕', annualAmount: 3600, paidAmount: 0 },
  { id: 'bill-utility', title: '家庭水电燃气物业费', emoji: '💡', annualAmount: 9600, paidAmount: 0 },
  { id: 'bill-travel', title: '全家年度度假旅行', emoji: '✈️', annualAmount: 25000, paidAmount: 0 },
  { id: 'bill-rent', title: '年度居住补贴（房租/月供）', emoji: '🏡', annualAmount: 48000, paidAmount: 0 },
];

export function pickRandomPostcard(
  ownedIds: CompanyId[],
  travelingId: CompanyId,
  charmId?: string
): PostcardTemplate {
  const ownedSet = new Set(ownedIds);
  const ssrCandidates = POSTCARD_CATALOG.filter(
    (p) =>
      p.rarity === 'SSR' &&
      p.companies.includes(travelingId) &&
      p.companies.every((cid) => ownedSet.has(cid))
  );

  // 带「跨城串门机票」时 75% 概率触发 SSR 合照；普通出差 35% 概率
  const ssrChance = charmId === 'ticket' ? 0.75 : 0.35;
  if (ssrCandidates.length > 0 && Math.random() < ssrChance) {
    return ssrCandidates[Math.floor(Math.random() * ssrCandidates.length)];
  }

  const solo = POSTCARD_CATALOG.filter(
    (p) => p.companies.length === 1 && p.companies[0] === travelingId
  );
  if (solo.length > 0) return solo[0];
  return POSTCARD_CATALOG[0];
}
