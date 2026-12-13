export type CompanyId =
  | 'moutai'
  | 'wuliangye'
  | 'cmb'
  | 'midea'
  | 'cypc'
  | 'shenhua'
  | 'tencent'
  | 'yili';

export interface CompanyProfile {
  id: CompanyId;
  code: string;
  name: string;
  alias: string;
  sector: string;
  toyName: string;
  defaultShares: number;
  stepShares: number;
}

export interface ComputedCompany extends CompanyProfile {
  shares: number;
}

export interface PunchRecord {
  holeIndex: number;
  companyId: CompanyId;
  code: string;
  name: string;
  date: string;
  active: boolean;
  buyReason?: string;
  punchedAt?: string;
  undoDeadline?: string;
  removedAt?: string;
}

export type BuyPackMode = 'expand' | 'refill' | 'not_needed';

export interface PunchCardSummary {
  maxActiveSlots: number;
  freeSlots: number;
  packSize: number;
  packPriceCny: number;
  undoWindowSeconds: number;
  activeCount: number;
  totalPunchesUsed: number;
  purchasedBatches: number;
  totalPunchCapacity: number;
  cabinetSlotCap: number;
  remainingPunches: number;
  needsOnboarding: boolean;
  canBuyPack: boolean;
  buyPackMode: BuyPackMode;
}

export interface PersistedGroupData {
  openId?: string;
  order: CompanyId[];
  holdings: Partial<Record<CompanyId, number>>;
  purchasedBatches: number;
  punchHistory: PunchRecord[];
  updatedAt?: string;
  punchCard?: PunchCardSummary;
}

export interface PunchHoldingResponse {
  punched: PunchRecord;
  punchCard: PunchCardSummary;
  state: PersistedGroupData;
}

export interface DeleteHoldingResponse {
  companyId: CompanyId;
  undone: boolean;
  refundedPunch: boolean;
  punchCard: PunchCardSummary;
  state: PersistedGroupData;
}

export interface UpdateSharesResponse {
  companyId: CompanyId;
  shares: number;
  deltaShares: number;
  source: 'manual' | 'reinvest';
  punchCard: PunchCardSummary;
  state: PersistedGroupData;
}

export interface PunchPackOrderResponse {
  outTradeNo: string;
  status: 'mock_paid' | 'pending' | 'paid';
  packMode: 'expand' | 'refill';
  batches: number;
  amountCny: number;
  wxPayParams?: {
    timeStamp: string;
    nonceStr: string;
    package: string;
    signType: string;
    paySign: string;
  };
  punchCard: PunchCardSummary;
  state?: PersistedGroupData;
}
