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
  | '__annual_letter_2026__'
  | '__annual_letter_2025__'
  | '__postcard_mailbox__'
  | '__omaha_vault__'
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
  order: CompanyId[];
  holdings: Partial<Record<CompanyId, number>>;
  signedChecks: string[];
  signedBuybacks: CompanyId[];
  readEvents: string[];
  purchasedBatches?: number;
  punchHistory?: PunchRecord[];
  awayMap?: Partial<Record<CompanyId, { companyId: CompanyId; note: string; departedAt: string; charm?: string }>>;
  postcards?: Array<{ uid: string; templateId: string; receivedAt: string; isNew: boolean; charmUsed?: string }>;
  vaultSpent?: number;
  lifeBills?: Array<{ id: string; title: string; emoji: string; annualAmount: number; paidAmount: number; paidByCompany?: CompanyId }>;
}
