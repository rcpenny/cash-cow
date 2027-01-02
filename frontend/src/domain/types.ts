export type CompanyId = string;

export type PhysicalType =
  | 'wine-moutai'
  | 'wine-wly'
  | 'bank'
  | 'appliance'
  | 'hydro'
  | 'energy'
  | 'tech-cloud'
  | 'dairy'
  | 'generic';

interface PhysicalSpec {
  unitName: string;
  shortUnit: string;
  totalOutput: number;
  depositsTotal?: number;
  verb?: string;
  product?: string;
  type: PhysicalType;
}

export interface CompanyProfile {
  id: CompanyId;
  code: string;
  name: string;
  alias: string;
  sector: string;
  stepShares: number;
  totalShares: number;
  revenue: number;
  grossMargin: number;
  roic?: number | null;
  roe?: number | null;
  healthNote?: string;
  healthStatus?: 'healthy' | 'watch';
  netProfit: number;
  freeCashFlow: number;
  totalDividend: number;
  dividendNote: string;
  dividendWarning: boolean;
  physical: PhysicalSpec;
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

export type TabKey = 'ledger' | 'report' | 'timeline';

export type SheetTarget =
  | null
  | CompanyId
  | '__punch_card__'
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
  punchHistory?: PunchRecord[];
}

interface BackendGroupFinancialSummary {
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

interface BackendSectorBreakdownItem {
  sector: number;
  sectorName: string;
  companyCount: number;
}

interface BackendPhysicalJSON {
  unitName?: string;
  shortUnit?: string;
  totalOutput?: number;
  depositsTotal?: number;
  verb?: string;
  product?: string;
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
  ttmRoic?: string | null;
  ttmRoe?: string | null;
  ttmNetProfit: string;
  ttmFreeCashFlow?: string | null;
  ttmOwnerEarnings: string;
  dividendCurrency: string;
  ttmDividend: string;
  ttmUpdatedQuarter: string;
  employeeCnt?: number | null;
  physicalJson?: BackendPhysicalJSON;
  admissionNote: string;
  healthNote?: string;
  healthStatus?: 'healthy' | 'watch';
  isCashCow: boolean;
}

interface BackendFXRate {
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
  roicPct?: string | null;
  roePct?: string | null;
  payoutRatioPct?: string | null;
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
  healthNote?: string;
  healthStatus?: 'healthy' | 'watch';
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
