export type CompanyId =
  | 'moutai'
  | 'wuliangye'
  | 'cmb'
  | 'midea'
  | 'cypc'
  | 'shenhua'
  | 'tencent'
  | 'yili';

export type PhysicalType =
  | 'wine-moutai'
  | 'wine-wly'
  | 'bank'
  | 'appliance'
  | 'hydro'
  | 'energy'
  | 'tech-cloud'
  | 'dairy';

export interface PayoutItem {
  date: string;
  month: string;
  label: string;
  ratio: number;
}

export interface BuybackInfo {
  date: string;
  cancelPct: number;
  totalAmount: number;
  label: string;
}

export interface CompanyEvent {
  id: string;
  date: string;
  tag: string;
  title: string;
  summary: string;
}

export interface PhysicalSpec {
  unitName: string;
  shortUnit: string;
  totalOutput: number;
  extraOutput?: number;
  depositsTotal?: number;
  secondaryText: (val: number, ratio: number) => string;
  warehouseTitle: string;
  warehouseDesc: string;
  type: PhysicalType;
}

export interface CompanyProfile {
  id: CompanyId;
  code: string;
  name: string;
  alias: string;
  sector: string;
  color: string;
  accent: string;
  defaultShares: number;
  demoAddShares?: number;
  stepShares: number;
  totalShares: number;
  revenue: number;
  grossMargin: number;
  netProfit: number;
  freeCashFlow: number;
  totalDividend: number;
  employees: number;
  dividendNote: string;
  dividendWarning: boolean;
  payoutMonths: PayoutItem[];
  buyback?: BuybackInfo;
  events: CompanyEvent[];
  physical: PhysicalSpec;
  pokeLines: Array<(c: ComputedCompany) => string>;
  admission: string;
}

export interface ComputedCompany extends CompanyProfile {
  shares: number;
  ratio: number;
  per100M: number;
  revenue: number;
  grossProfit: number;
  netProfit: number;
  freeCashFlow: number;
  dividend: number;
  exclusiveSeconds: number;
  physicalVal: number;
}

export type FeedFilter = 'all' | 'dividend' | 'buyback' | 'milestone';

export type TimelineItem =
  | {
      type: 'dividend';
      date: string;
      id: string;
      month: string;
      label: string;
      alias: string;
      name: string;
      amount: number;
    }
  | {
      type: 'buyback';
      date: string;
      id: CompanyId;
      name: string;
      alias: string;
      label: string;
      pct: number;
      bonusShares: number;
      beforePer100M: number;
      afterPer100M: number;
      valueEq: number;
    }
  | {
      type: 'milestone';
      date: string;
      id: string;
      name: string;
      alias: string;
      tag: string;
      title: string;
      summary: string;
    };

export type TabKey = 'home' | 'treasury' | 'hq';
export type HomeMode = 'map' | 'list';
export type SheetTarget =
  | null
  | CompanyId
  | '__company_catalog__'
  | '__about_fund__'
  | '__about_compliance__'
  | '__about_feedback__';

export interface PunchRecord {
  companyId: CompanyId;
  code: string;
  name: string;
  date: string;
  punchedAt?: string;
  reason?: string;
  active: boolean;
}

export interface PersistedGroupData {
  order?: CompanyId[];
  holdings: Partial<Record<CompanyId, number>>;
  signedChecks?: string[];
  signedBuybacks?: CompanyId[];
  readEvents?: string[];
  punchCapacity?: number;
  purchasedBatches?: number;
  punchHistory?: PunchRecord[];
  vaultSpent?: number;
  lifeBills?: Array<{ id: string; title: string; emoji: string; annualAmount: number; paidAmount: number; paidByCompany?: CompanyId }>;
  createdAt?: string;
  updatedAt?: string;
}

export interface BackendGroupFinancialSummary {
  totalRevenueCny: string;
  totalGrossProfitCny: string;
  totalNetProfitCny: string;
  totalOwnerEarningsCny: string;
  totalDividendCny: string;
  monthlyDividendCny: string;
  grossMarginPct: string | null;
  netMarginPct: string | null;
  payoutRatioPct: string | null;
}

export interface BackendSectorBreakdownItem {
  sector: number;
  sectorName: string;
  companyCount: number;
}

export interface BackendPhysicalJSON {
  unitName?: string;
  shortUnit?: string;
  totalOutput?: number;
  depositsTotal?: number;
}

export interface BackendCompany {
  id: CompanyId;
  code: string;
  name: string;
  alias: string;
  sector: number;
  sectorName: string;
  subSector: number;
  subSectorName: string;
  totalShares: number;
  reportCurrency: string;
  ttmRevenue: string;
  ttmGrossMargin?: string | null;
  ttmNetProfit: string;
  ttmFreeCashFlow?: string | null;
  ttmOwnerEarnings: string;
  dividendCurrency: string;
  ttmDividend: string;
  ttmUpdatedQuarter: string;
  employeeCnt?: number | null;
  physicalJson?: BackendPhysicalJSON;
  admissionNote: string;
  isCashCow: boolean;
}

export interface BackendFXRate {
  currency: string;
  rateToCny: string;
  updatedAt?: string;
}

export interface CompaniesCatalogResponse {
  companies: BackendCompany[];
  fxRates: BackendFXRate[];
}

export interface BackendHoldingSummaryItem {
  companyId: CompanyId;
  code: string;
  name: string;
  alias: string;
  sector: number;
  sectorName: string;
  subSector: number;
  subSectorName: string;
  isCashCow: boolean;
  shares: number;
  totalShares: number;
  per100M: string;
  reportCurrency: string;
  revenue: string;
  grossMarginPct: string | null;
  grossProfit: string | null;
  netProfit: string;
  freeCashFlow: string | null;
  ownerEarnings: string;
  dividendCurrency: string;
  dividend: string;
  revenueCny: string;
  netProfitCny: string;
  ownerEarningsCny: string;
  dividendCny: string;
  exclusiveSeconds: string;
  physicalVal: string | null;
  physicalJson?: BackendPhysicalJSON;
}

export interface HoldingGroupSummaryResponse {
  baseCurrency: string;
  companyCount: number;
  groupStartedAt: string;
  holdingDays: number;
  fxRates: Record<string, string>;
  summary: BackendGroupFinancialSummary;
  sectorBreakdown: BackendSectorBreakdownItem[];
  holdings: BackendHoldingSummaryItem[];
}


export type EventCategory = 'capital' | 'product' | 'mgmt';

export interface BackendEventFeedItem {
  id: number;
  companyId: CompanyId;
  companyCode: string;
  companyName: string;
  category: EventCategory;
  eventDate: string;
  factSummary: string;
  ownerTake: string;
  userShares: number;
  userDividendCny?: string;
  userImpactText?: string;
  sourceName: string;
  sourceUrl?: string;
}

export interface BackendEventsResponse {
  events: BackendEventFeedItem[];
  total: number;
}


export interface BackendUserFeedback {
  id: number;
  userId: number;
  feedbackDate: string;
  category: 'wishlist' | 'suggestion' | 'bug';
  content: string;
  status: 'pending' | 'accepted' | 'resolved' | 'closed';
  replyContent?: string;
  repliedAt?: string;
  replyReadAt?: string;
  createdAt: string;
}

export interface BackendFeedbackListResponse {
  feedbacks: BackendUserFeedback[];
  unreadReplyCount: number;
}
