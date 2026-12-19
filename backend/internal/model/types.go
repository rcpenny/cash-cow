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
	UserID    uint64 `json:"userId"`
	OpenID    string `json:"openId"`
	UnionID   string `json:"unionId,omitempty"`
	CreatedAt string `json:"createdAt,omitempty"`
	UpdatedAt string `json:"updatedAt,omitempty"`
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

	FeedbackStatusPending = "pending"
)

var ValidFeedbackCategories = map[string]bool{
	FeedbackCategoryWishlist:   true,
	FeedbackCategorySuggestion: true,
	FeedbackCategoryBug:        true,
}

// UserFeedback 对应 005_user_feedbacks.sql
type UserFeedback struct {
	ID           uint64 `json:"id"`
	UserID       uint64 `json:"userId"`
	OpenID       string `json:"-"`
	FeedbackDate string `json:"feedbackDate"`
	Category     string `json:"category"`
	Content      string `json:"content"`
	Status       string `json:"status"`
	CreatedAt    string `json:"createdAt"`
}

// UserState 本地 JSON 模拟存储的用户状态（对应 users + user_holdings）
type UserState struct {
	UserID    uint64            `json:"userId"`
	OpenID    string            `json:"openId"`
	Holdings  map[string]uint64 `json:"holdings"`
	CreatedAt string            `json:"createdAt"`
	UpdatedAt string            `json:"updatedAt"`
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

var ValidCompanyIDs = func() map[string]bool {
	m := make(map[string]bool)
	for _, c := range DefaultCompanies() {
		m[c.ID] = true
	}
	return m
}()

func DefaultUserState(openID, now string) *UserState {
	return &UserState{
		UserID: 1,
		OpenID: openID,
		Holdings: map[string]uint64{
			"moutai":    900,
			"wuliangye": 4800,
			"cmb":       15000,
			"midea":     3000,
			"tencent":   1500,
		},
		CreatedAt: now,
		UpdatedAt: now,
	}
}

func EmptyUserState(openID, now string) *UserState {
	return &UserState{
		UserID:    1,
		OpenID:    openID,
		Holdings:  map[string]uint64{},
		CreatedAt: now,
		UpdatedAt: now,
	}
}
