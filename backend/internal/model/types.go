package model

import (
	"encoding/json"

	"cashcow-backend/internal/domain/consts"
)

// Company 对应 001_companies.sql
type Company struct {
	ID                string           `json:"id"`
	Code              string           `json:"code"`
	Name              string           `json:"name"`
	Alias             string           `json:"alias"`
	Sector            consts.Sector    `json:"sector"`
	SectorName        string           `json:"sectorName"`
	SubSector         consts.SubSector `json:"subSector"`
	SubSectorName     string           `json:"subSectorName"`
	TotalShares       uint64           `json:"totalShares"`
	ReportCurrency    string           `json:"reportCurrency"`
	TTMRevenue        string           `json:"ttmRevenue"`
	TTMGrossMargin    *string          `json:"ttmGrossMargin,omitempty"`
	TTMNetProfit      string           `json:"ttmNetProfit"`
	TTMFreeCashFlow   *string          `json:"ttmFreeCashFlow,omitempty"`
	TTMOwnerEarnings  string           `json:"ttmOwnerEarnings"`
	DividendCurrency  string           `json:"dividendCurrency"`
	TTMDividend       string           `json:"ttmDividend"`
	TTMUpdatedQuarter string           `json:"ttmUpdatedQuarter"`
	EmployeeCnt       *uint32          `json:"employeeCnt,omitempty"`
	PhysicalJSON      json.RawMessage  `json:"physicalJson"`
	AdmissionNote     string           `json:"admissionNote"`
	IsCashCow         bool             `json:"isCashCow"`
}

// FXRate 对应 002_fx_rates.sql
type FXRate struct {
	Currency  string `json:"currency"`
	RateToCNY string `json:"rateToCny"`
	UpdatedAt string `json:"updatedAt,omitempty"`
}

// User 对应 003_users.sql
type User struct {
	UserID        uint64 `json:"userId"`
	OpenID        string `json:"openId"`
	UnionID       string `json:"unionId,omitempty"`
	PunchCapacity uint32 `json:"punchCapacity"`
	CreatedAt     string `json:"createdAt,omitempty"`
	UpdatedAt     string `json:"updatedAt,omitempty"`
}

// UserHolding 对应 004_user_holdings.sql
type UserHolding struct {
	UserID    uint64 `json:"userId"`
	CompanyID string `json:"companyId"`
	Shares    uint64 `json:"shares"`
	CreatedAt string `json:"createdAt,omitempty"`
	UpdatedAt string `json:"updatedAt,omitempty"`
}

const (
	FeedbackCategoryWishlist   = "wishlist"
	FeedbackCategorySuggestion = "suggestion"
	FeedbackCategoryBug        = "bug"

	FeedbackStatusPending  = "pending"
	FeedbackStatusAccepted = "accepted"
	FeedbackStatusResolved = "resolved"
	FeedbackStatusClosed   = "closed"
)

var ValidFeedbackCategories = map[string]bool{
	FeedbackCategoryWishlist:   true,
	FeedbackCategorySuggestion: true,
	FeedbackCategoryBug:        true,
}

var ValidFeedbackStatuses = map[string]bool{
	FeedbackStatusPending:  true,
	FeedbackStatusAccepted: true,
	FeedbackStatusResolved: true,
	FeedbackStatusClosed:   true,
}

// UserFeedback 对应 005_user_feedbacks.sql（含开发者回信与已读状态）
type UserFeedback struct {
	ID           uint64 `json:"id"`
	UserID       uint64 `json:"userId"`
	OpenID       string `json:"-"`
	MaskedOpenID string `json:"maskedOpenId,omitempty"`
	FeedbackDate string `json:"feedbackDate"`
	Category     string `json:"category"`
	Content      string `json:"content"`
	Status       string `json:"status"`
	ReplyContent string `json:"replyContent,omitempty"`
	RepliedAt    string `json:"repliedAt,omitempty"`
	ReplyReadAt  string `json:"replyReadAt,omitempty"`
	CreatedAt    string `json:"createdAt"`
}

const (
	FreePunchSlots    uint32 = 4
	PackPunchSize     uint32 = 4
	MaxPunchSlots     uint32 = 20
	MaxBuyReasonRunes        = 140
)

// PunchRecord 对应 006_user_punches.sql（永恒打孔席位；active 派生自当前 shares > 0）
type PunchRecord struct {
	CompanyID string `json:"companyId"`
	Code      string `json:"code"`
	Name      string `json:"name"`
	Date      string `json:"date"`
	PunchedAt string `json:"punchedAt"`
	Reason    string `json:"reason,omitempty"`
	Active    bool   `json:"active"`
}

// UserState 本地 JSON 模拟存储的用户状态（对应 users + user_holdings + user_punches）
type UserState struct {
	UserID        uint64            `json:"userId"`
	OpenID        string            `json:"openId"`
	PunchCapacity uint32            `json:"punchCapacity"`
	Order         []string          `json:"order"`
	Holdings      map[string]uint64 `json:"holdings"`
	PunchHistory  []PunchRecord     `json:"punchHistory"`
	CreatedAt     string            `json:"createdAt"`
	UpdatedAt     string            `json:"updatedAt"`
}

func strPtr(s string) *string { return &s }
func u32Ptr(v uint32) *uint32 { return &v }

// DefaultFXRates 对应 seeds/dev_seed.sql 的汇率种子数据（2026-12 参考中间价）
func DefaultFXRates() []FXRate {
	return []FXRate{
		{Currency: "HKD", RateToCNY: "0.856200"},
	}
}

// DefaultCompanies 对应 seeds/dev_seed.sql 的 8 家严选公司（核心 5 家为 2026Q3 滚动 TTM 真实数据）
func DefaultCompanies() []Company {
	list := []Company{
		{
			ID: "moutai", Code: "600519.SH", Name: "贵州茅台", Alias: "茅台镇名酒厂",
			Sector: consts.SectorConsumer, SubSector: consts.SubSectorPremiumBaijiu,
			TotalShares: 1252270215, ReportCurrency: "CNY",
			TTMRevenue: "174434000000.00", TTMGrossMargin: strPtr("0.8998"),
			TTMNetProfit: "82160000000.00", TTMFreeCashFlow: strPtr("104256000000.00"),
			TTMOwnerEarnings: "104256000000.00", DividendCurrency: "CNY",
			TTMDividend: "65034000000.00", TTMUpdatedQuarter: "2026Q3",
			EmployeeCnt:   u32Ptr(34992),
			PhysicalJSON:  json.RawMessage(`{"unitName":"瓶飞天茅台","shortUnit":"瓶","totalOutput":99403200}`),
			AdmissionNote: "连续 20+ 年现金分红 · 自由现金流充沛 · 实施回购注销",
			IsCashCow:     true,
		},
		{
			ID: "wuliangye", Code: "000858.SZ", Name: "五粮液", Alias: "宜宾浓香酒厂",
			Sector: consts.SectorConsumer, SubSector: consts.SubSectorStrongBaijiu,
			TotalShares: 3881608005, ReportCurrency: "CNY",
			TTMRevenue: "42750000000.00", TTMGrossMargin: strPtr("0.7934"),
			TTMNetProfit: "12190000000.00", TTMFreeCashFlow: strPtr("139000000.00"),
			TTMOwnerEarnings: "139000000.00", DividendCurrency: "CNY",
			TTMDividend: "20014000000.00", TTMUpdatedQuarter: "2026Q3",
			EmployeeCnt:   u32Ptr(25216),
			PhysicalJSON:  json.RawMessage(`{"unitName":"瓶主品牌五粮液","shortUnit":"瓶","totalOutput":41244600}`),
			AdmissionNote: "连续 20+ 年现金分红 · 2024-2026 明确 200 亿保底分红承诺",
			IsCashCow:     true,
		},
		{
			ID: "cmb", Code: "600036.SH", Name: "招商银行", Alias: "精品私人银行",
			Sector: consts.SectorFinance, SubSector: consts.SubSectorRetailBanking,
			TotalShares: 25219845601, ReportCurrency: "CNY",
			TTMRevenue: "350958000000.00", TTMGrossMargin: nil,
			TTMNetProfit: "152889000000.00", TTMFreeCashFlow: nil,
			TTMOwnerEarnings: "152889000000.00", DividendCurrency: "CNY",
			TTMDividend: "50843000000.00", TTMUpdatedQuarter: "2026Q3",
			EmployeeCnt:   u32Ptr(121585),
			PhysicalJSON:  json.RawMessage(`{"unitName":"万元贷款规模","shortUnit":"万贷","totalOutput":725805800,"depositsTotal":983613000}`),
			AdmissionNote: "连续 20+ 年稳定分红 · 分红率 >= 35% · 零售金融护城河",
			IsCashCow:     true,
		},
		{
			ID: "midea", Code: "000333.SZ", Name: "美的集团", Alias: "家电科技工厂",
			Sector: consts.SectorIndustry, SubSector: consts.SubSectorSmartMfg,
			TotalShares: 7597145346, ReportCurrency: "CNY",
			TTMRevenue: "462810000000.00", TTMGrossMargin: strPtr("0.2565"),
			TTMNetProfit: "47455000000.00", TTMFreeCashFlow: strPtr("25325000000.00"),
			TTMOwnerEarnings: "25325000000.00", DividendCurrency: "CNY",
			TTMDividend: "32668000000.00", TTMUpdatedQuarter: "2026Q3",
			EmployeeCnt:   u32Ptr(198570),
			PhysicalJSON:  json.RawMessage(`{"unitName":"台美的空调","shortUnit":"台","totalOutput":71830000}`),
			AdmissionNote: "连续 10+ 年高比例分红 · 持续大额回购注销 · FCF 充沛",
			IsCashCow:     true,
		},
		{
			ID: "cypc", Code: "600900.SH", Name: "长江电力", Alias: "三峡梯级水电站",
			Sector: consts.SectorUtility, SubSector: consts.SubSectorHydropower,
			TotalShares: 24468217716, ReportCurrency: "CNY",
			TTMRevenue: "86500000000.00", TTMGrossMargin: strPtr("0.5850"),
			TTMNetProfit: "34200000000.00", TTMFreeCashFlow: strPtr("42500000000.00"),
			TTMOwnerEarnings: "42500000000.00", DividendCurrency: "CNY",
			TTMDividend: "24000000000.00", TTMUpdatedQuarter: "2026Q3",
			EmployeeCnt:   u32Ptr(4850),
			PhysicalJSON:  json.RawMessage(`{"unitName":"度清洁水电","shortUnit":"度","totalOutput":295000000000}`),
			AdmissionNote: "章程承诺分红率 >= 70% · 永续类公用事业现金流",
			IsCashCow:     true,
		},
		{
			ID: "shenhua", Code: "601088.SH", Name: "中国神华", Alias: "一体化能源矿山",
			Sector: consts.SectorEnergy, SubSector: consts.SubSectorEnergyMining,
			TotalShares: 19868519955, ReportCurrency: "CNY",
			TTMRevenue: "338000000000.00", TTMGrossMargin: strPtr("0.3480"),
			TTMNetProfit: "58600000000.00", TTMFreeCashFlow: strPtr("64000000000.00"),
			TTMOwnerEarnings: "64000000000.00", DividendCurrency: "CNY",
			TTMDividend: "44900000000.00", TTMUpdatedQuarter: "2026Q3",
			EmployeeCnt:   u32Ptr(83000),
			PhysicalJSON:  json.RawMessage(`{"unitName":"吨优质商品煤","shortUnit":"吨","totalOutput":327000000}`),
			AdmissionNote: "连续高分红（分红率 > 70%）· 煤电路港一体化护城河",
			IsCashCow:     true,
		},
		{
			ID: "tencent", Code: "00700.HK", Name: "腾讯控股", Alias: "数字生态与云总部",
			Sector: consts.SectorTech, SubSector: consts.SubSectorDigitalTech,
			TotalShares: 9120235999, ReportCurrency: "CNY",
			TTMRevenue: "802016000000.00", TTMGrossMargin: strPtr("0.5665"),
			TTMNetProfit: "236469000000.00", TTMFreeCashFlow: strPtr("37028000000.00"),
			TTMOwnerEarnings: "37028000000.00", DividendCurrency: "HKD",
			TTMDividend: "48337250794.70", TTMUpdatedQuarter: "2026Q3",
			EmployeeCnt:   u32Ptr(105000),
			PhysicalJSON:  json.RawMessage(`{"unitName":"位微信日常用户","shortUnit":"位用户","totalOutput":1380000000}`),
			AdmissionNote: "现金分红 + 800 亿港元级回购注销 · 超级国民级数字基建",
			IsCashCow:     true,
		},
		{
			ID: "yili", Code: "600887.SH", Name: "伊利股份", Alias: "呼伦贝尔大牧场",
			Sector: consts.SectorConsumer, SubSector: consts.SubSectorDairy,
			TotalShares: 6366000000, ReportCurrency: "CNY",
			TTMRevenue: "115800000000.00", TTMGrossMargin: strPtr("0.3380"),
			TTMNetProfit: "10800000000.00", TTMFreeCashFlow: strPtr("11400000000.00"),
			TTMOwnerEarnings: "11400000000.00", DividendCurrency: "CNY",
			TTMDividend: "7760000000.00", TTMUpdatedQuarter: "2026Q3",
			EmployeeCnt:   u32Ptr(62000),
			PhysicalJSON:  json.RawMessage(`{"unitName":"箱草原纯牛奶","shortUnit":"箱","totalOutput":3500000000}`),
			AdmissionNote: "连续多年高比例现金分红（分红率 > 70%）· 日常刚需消费现金流",
			IsCashCow:     true,
		},
	}
	for i := range list {
		list[i].SectorName = list[i].Sector.Name()
		list[i].SubSectorName = list[i].SubSector.Name()
	}
	return list
}

var CompanyByID = func() map[string]Company {
	m := make(map[string]Company)
	for _, c := range DefaultCompanies() {
		m[c.ID] = c
	}
	return m
}()

var ValidCompanyIDs = func() map[string]bool {
	m := make(map[string]bool)
	for id := range CompanyByID {
		m[id] = true
	}
	return m
}()

func DefaultUserState(openID, now string) *UserState {
	dateStr := now
	if len(dateStr) >= 10 {
		dateStr = dateStr[:10]
	}
	demoItems := []struct {
		id     string
		shares uint64
		reason string
	}{
		{"moutai", 900, "赤水河稀缺产区与顶级现金流，准备拿十年。"},
		{"wuliangye", 4800, "浓香龙头分红稳健，估值合理。"},
		{"cmb", 15000, "零售之王，高分红率持续回报股东。"},
		{"midea", 3000, "全球制造效率标杆，分红回购两手抓。"},
		{"tencent", 1500, "超级国民级数字基建，持续现金分红与大额回购注销。"},
	}

	order := make([]string, 0, len(demoItems))
	holdings := make(map[string]uint64, len(demoItems))
	punches := make([]PunchRecord, 0, len(demoItems))
	for _, item := range demoItems {
		c := CompanyByID[item.id]
		order = append(order, item.id)
		holdings[item.id] = item.shares
		punches = append(punches, PunchRecord{
			CompanyID: item.id,
			Code:      c.Code,
			Name:      c.Name,
			Date:      dateStr,
			PunchedAt: now,
			Reason:    item.reason,
			Active:    true,
		})
	}

	return &UserState{
		UserID:        1,
		OpenID:        openID,
		PunchCapacity: 8,
		Order:         order,
		Holdings:      holdings,
		PunchHistory:  punches,
		CreatedAt:     now,
		UpdatedAt:     now,
	}
}

const (
	EventCategoryCapital = "capital"
	EventCategoryProduct = "product"
	EventCategoryMgmt    = "mgmt"

	EventStatusDraft     = "draft"
	EventStatusPublished = "published"
)

var ValidEventCategories = map[string]bool{
	EventCategoryCapital: true,
	EventCategoryProduct: true,
	EventCategoryMgmt:    true,
}

// CompanyEvent 对应 007_company_events.sql（公共层公司经营动态）
type CompanyEvent struct {
	ID               uint64  `json:"id"`
	CompanyID        string  `json:"companyId"`
	Category         string  `json:"category"` // capital / product / mgmt
	EventDate        string  `json:"eventDate"`
	FactSummary      string  `json:"factSummary"`
	OwnerTake        string  `json:"ownerTake"`
	DividendPerShare *string `json:"dividendPerShare,omitempty"`
	DividendCurrency *string `json:"dividendCurrency,omitempty"`
	BuybackCancelPct *string `json:"buybackCancelPct,omitempty"`
	SourceName       string  `json:"sourceName"`
	SourceURL        string  `json:"sourceUrl,omitempty"`
	Status           string  `json:"status"` // draft / published
}

// EventFeedItem 返回给前端「动态」Tab 的单条集团电报（带用户个性化持股测算）
type EventFeedItem struct {
	ID              uint64 `json:"id"`
	CompanyID       string `json:"companyId"`
	CompanyCode     string `json:"companyCode"`
	CompanyName     string `json:"companyName"`
	Category        string `json:"category"`
	EventDate       string `json:"eventDate"`
	FactSummary     string `json:"factSummary"`
	OwnerTake       string `json:"ownerTake"`
	UserShares      uint64 `json:"userShares"`
	UserDividendCny string `json:"userDividendCny,omitempty"`
	UserImpactText  string `json:"userImpactText,omitempty"`
	SourceName      string `json:"sourceName"`
	SourceURL       string `json:"sourceUrl,omitempty"`
}

// DefaultCompanyEvents 对应 seeds/dev_seed.sql 的 2026年11–12月美的+茅台已审动态
func DefaultCompanyEvents() []CompanyEvent {
	return []CompanyEvent{
		{
			ID:          1,
			CompanyID:   "midea",
			Category:    EventCategoryMgmt,
			EventDate:   "2026-12-24",
			FactSummary: "何享健将 3,000 万股（28.4 亿）内部转入「广东辰略」，年约 1.29 亿分红永续定向研发，非减持。",
			OwnerTake:   "实控人没往外减持，而是把这笔分红划去专做基础研发，这份长期心思对小股东挺友好。",
			SourceName:  "深交所公告",
			Status:      EventStatusPublished,
		},
		{
			ID:               2,
			CompanyID:        "moutai",
			Category:         EventCategoryCapital,
			EventDate:        "2026-12-18",
			FactSummary:      "2026 年中期分红派发落地，每股派现 25.60 元、合计派发 320.02 亿元，创中期分红新高。",
			OwnerTake:        "年底大红包破纪录啦！320 亿真现金直接打进账，当这帮酿酒人的老板实在太踏实了！",
			DividendPerShare: strPtr("25.6000"),
			DividendCurrency: strPtr("CNY"),
			SourceName:       "上交所公告",
			Status:           EventStatusPublished,
		},
		{
			ID:          3,
			CompanyID:   "moutai",
			Category:    EventCategoryMgmt,
			EventDate:   "2026-12-14",
			FactSummary: "市场工作会定调 2027 渠道转型，推行低库存考核与社会渠道「赛马」机制，紧盯真实动销。",
			OwnerTake:   "行情冷也不靠压货灌水，老老实实盯紧低库存和真实开瓶——帮咱看厂的管理层很清醒！",
			SourceName:  "证券时报 / 茅台市场工作会",
			Status:      EventStatusPublished,
		},
		{
			ID:               4,
			CompanyID:        "midea",
			Category:         EventCategoryCapital,
			EventDate:        "2026-12-11",
			FactSummary:      "121.06 亿回购收官，1.48 亿股正式注销，总股本由 76.31 亿降至 74.82 亿股。",
			OwnerTake:        "一分钱没多掏，咱手里美的的持股比例直接白涨 1.95%，这波注销式回购太解气了！",
			BuybackCancelPct: strPtr("1.950"),
			SourceName:       "深交所公告",
			Status:           EventStatusPublished,
		},
		{
			ID:          5,
			CompanyID:   "moutai",
			Category:    EventCategoryMgmt,
			EventDate:   "2026-11-28",
			FactSummary: "北京、上海等多家历史合资贸易公司启动清算注销，配额统一收回茅台销售公司直管。",
			OwnerTake:   "把历史中间商清干净，以前漏出去的渠道利润终于全收回来，归咱全体股东了！",
			SourceName:  "36氪 / 公开工商信息",
			Status:      EventStatusPublished,
		},
		{
			ID:          6,
			CompanyID:   "midea",
			Category:    EventCategoryProduct,
			EventDate:   "2026-11-18",
			FactSummary: "免打孔分体空调 PortaSplit 与 R290 环保系列亮相西班牙暖通展，欧洲本地化渠道持续扩张。",
			OwnerTake:   "咱家的免打孔空调在欧洲卖到断货、二手还溢价，老外排着队给咱厂子买单的感觉太爽了！",
			SourceName:  "Midea 官网 / 西班牙 C&R 展",
			Status:      EventStatusPublished,
		},
	}
}
