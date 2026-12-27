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
	TTMROIC           *string          `json:"ttmRoic,omitempty"`
	TTMROE            *string          `json:"ttmRoe,omitempty"`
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

// DefaultCompanies 对应 seeds/dev_seed.sql 的 21 家严选核心 A 股现金牛（2026Q3 真实滚动 TTM 数据，全 CNY）
func DefaultCompanies() []Company {
	list := []Company{
		{
			ID: "moutai", Code: "600519.SH", Name: "贵州茅台", Alias: "茅台镇名酒厂",
			Sector: consts.SectorConsumer, SubSector: consts.SubSectorPremiumBaijiu,
			TotalShares: 1250081601, ReportCurrency: "CNY",
			TTMRevenue: "174433934764.98", TTMGrossMargin: strPtr("0.9005"),
			TTMROIC: strPtr("0.3142"), TTMROE: strPtr("0.3253"),
			TTMNetProfit: "82160746371.45", TTMFreeCashFlow: strPtr("105089651604.89"),
			TTMOwnerEarnings: "105089651604.89", DividendCurrency: "CNY",
			TTMDividend: "67034663290.79", TTMUpdatedQuarter: "2026Q3",
			EmployeeCnt:   u32Ptr(34992),
			PhysicalJSON:  json.RawMessage(`{"unitName":"瓶飞天茅台","shortUnit":"瓶","totalOutput":99403200}`),
			AdmissionNote: "连续 20+ 年现金分红 · 自由现金流充沛 · 实施回购注销",
			IsCashCow:     true,
		},
		{
			ID: "wuliangye", Code: "000858.SZ", Name: "五粮液", Alias: "宜宾浓香酒厂",
			Sector: consts.SectorConsumer, SubSector: consts.SubSectorStrongBaijiu,
			TotalShares: 3881608005, ReportCurrency: "CNY",
			TTMRevenue: "42749256079.60", TTMGrossMargin: strPtr("0.8065"),
			TTMROIC: strPtr("0.0512"), TTMROE: strPtr("0.0689"),
			TTMNetProfit: "12190352881.36", TTMFreeCashFlow: strPtr("368330585.55"),
			TTMOwnerEarnings: "368330585.55", DividendCurrency: "CNY",
			TTMDividend: "10013326722.70", TTMUpdatedQuarter: "2026Q3",
			EmployeeCnt:   u32Ptr(25216),
			PhysicalJSON:  json.RawMessage(`{"unitName":"瓶主品牌五粮液","shortUnit":"瓶","totalOutput":41244600}`),
			AdmissionNote: "连续 20+ 年现金分红 · 2024-2026 明确 200 亿保底分红承诺",
			IsCashCow:     true,
		},
		{
			ID: "yili", Code: "600887.SH", Name: "伊利股份", Alias: "呼伦贝尔大牧场",
			Sector: consts.SectorConsumer, SubSector: consts.SubSectorDairy,
			TotalShares: 6325360667, ReportCurrency: "CNY",
			TTMRevenue: "119180806917.32", TTMGrossMargin: strPtr("0.3514"),
			TTMROIC: strPtr("0.0988"), TTMROE: strPtr("0.2087"),
			TTMNetProfit: "9942834032.29", TTMFreeCashFlow: strPtr("17453467277.93"),
			TTMOwnerEarnings: "17453467277.93", DividendCurrency: "CNY",
			TTMDividend: "8349476080.44", TTMUpdatedQuarter: "2026Q3",
			EmployeeCnt:   u32Ptr(62000),
			PhysicalJSON:  json.RawMessage(`{"unitName":"箱草原纯牛奶","shortUnit":"箱","totalOutput":3500000000}`),
			AdmissionNote: "连续多年高比例现金分红（分红率 > 70%）· 日常刚需消费现金流",
			IsCashCow:     true,
		},
		{
			ID: "cmb", Code: "600036.SH", Name: "招商银行", Alias: "精品私人银行",
			Sector: consts.SectorFinance, SubSector: consts.SubSectorRetailBanking,
			TotalShares: 25219845601, ReportCurrency: "CNY",
			TTMRevenue: "350964000000.00", TTMGrossMargin: nil,
			TTMROIC: nil, TTMROE: strPtr("0.1344"),
			TTMNetProfit: "152885000000.00", TTMFreeCashFlow: nil,
			TTMOwnerEarnings: "152885000000.00", DividendCurrency: "CNY",
			TTMDividend: "50843208731.62", TTMUpdatedQuarter: "2026Q3",
			EmployeeCnt:   u32Ptr(121585),
			PhysicalJSON:  json.RawMessage(`{"unitName":"万元贷款规模","shortUnit":"万贷","totalOutput":725805800,"depositsTotal":983613000}`),
			AdmissionNote: "连续 20+ 年稳定分红 · 分红率 >= 35% · 零售金融护城河",
			IsCashCow:     true,
		},
		{
			ID: "abc", Code: "601288.SH", Name: "农业银行", Alias: "县域金融大金库",
			Sector: consts.SectorFinance, SubSector: consts.SubSectorStateBanking,
			TotalShares: 349983033873, ReportCurrency: "CNY",
			TTMRevenue: "793242000000.00", TTMGrossMargin: nil,
			TTMROIC: nil, TTMROE: strPtr("0.1016"),
			TTMNetProfit: "306728000000.00", TTMFreeCashFlow: nil,
			TTMOwnerEarnings: "306728000000.00", DividendCurrency: "CNY",
			TTMDividend: "90890593896.82", TTMUpdatedQuarter: "2026Q3",
			PhysicalJSON:  json.RawMessage(`{"unitName":"万元信贷投放","shortUnit":"万贷","totalOutput":2490000000,"depositsTotal":3030000000}`),
			AdmissionNote: "县域网点护城河 · 连续多年稳定 30% 现金分红率",
			IsCashCow:     true,
		},
		{
			ID: "pingan", Code: "601318.SH", Name: "中国平安", Alias: "综合金融保险塔",
			Sector: consts.SectorFinance, SubSector: consts.SubSectorInsurance,
			TotalShares: 18107641995, ReportCurrency: "CNY",
			TTMRevenue: "945700000000.00", TTMGrossMargin: nil,
			TTMROIC: nil, TTMROE: strPtr("0.1400"),
			TTMNetProfit: "98567000000.00", TTMFreeCashFlow: nil,
			TTMOwnerEarnings: "98567000000.00", DividendCurrency: "CNY",
			TTMDividend: "49433862646.35", TTMUpdatedQuarter: "2026Q3",
			PhysicalJSON:  json.RawMessage(`{"unitName":"万元保单服务","shortUnit":"万保","totalOutput":1650000000,"depositsTotal":560000000}`),
			AdmissionNote: "综合金融与寿险龙头 · 连续十余年现金分红稳步增长",
			IsCashCow:     true,
		},
		{
			ID: "shenhua", Code: "601088.SH", Name: "中国神华", Alias: "一体化能源矿山",
			Sector: consts.SectorEnergy, SubSector: consts.SubSectorEnergyMining,
			TotalShares: 21689434304, ReportCurrency: "CNY",
			TTMRevenue: "319296000000.00", TTMGrossMargin: strPtr("0.3511"),
			TTMROIC: strPtr("0.0988"), TTMROE: strPtr("0.1276"),
			TTMNetProfit: "54472000000.00", TTMFreeCashFlow: strPtr("36912000000.00"),
			TTMOwnerEarnings: "36912000000.00", DividendCurrency: "CNY",
			TTMDividend: "43595762951.04", TTMUpdatedQuarter: "2026Q3",
			EmployeeCnt:   u32Ptr(83000),
			PhysicalJSON:  json.RawMessage(`{"unitName":"吨优质商品煤","shortUnit":"吨","totalOutput":327000000}`),
			AdmissionNote: "连续高分红（分红率 > 70%）· 煤电路港一体化护城河",
			IsCashCow:     true,
		},
		{
			ID: "cnooc", Code: "600938.SH", Name: "中国海油", Alias: "海上油气钻井台",
			Sector: consts.SectorEnergy, SubSector: consts.SubSectorOilGas,
			TotalShares: 47529953984, ReportCurrency: "CNY",
			TTMRevenue: "441291000000.00", TTMGrossMargin: strPtr("0.5287"),
			TTMROIC: strPtr("0.1391"), TTMROE: strPtr("0.1564"),
			TTMNetProfit: "139229000000.00", TTMFreeCashFlow: strPtr("121418000000.00"),
			TTMOwnerEarnings: "121418000000.00", DividendCurrency: "CNY",
			TTMDividend: "61411077045.03", TTMUpdatedQuarter: "2026Q3",
			PhysicalJSON:  json.RawMessage(`{"unitName":"桶油当量产出","shortUnit":"桶","totalOutput":720000000}`),
			AdmissionNote: "桶油成本全球领先 · 承诺高分红下限 · 现金流极厚",
			IsCashCow:     true,
		},
		{
			ID: "petrochina", Code: "601857.SH", Name: "中国石油", Alias: "陆上油气大动脉",
			Sector: consts.SectorEnergy, SubSector: consts.SubSectorOilGas,
			TotalShares: 183020977818, ReportCurrency: "CNY",
			TTMRevenue: "3016470000000.00", TTMGrossMargin: strPtr("0.2241"),
			TTMROIC: strPtr("0.0853"), TTMROE: strPtr("0.1010"),
			TTMNetProfit: "185257000000.00", TTMFreeCashFlow: strPtr("168363000000.00"),
			TTMOwnerEarnings: "168363000000.00", DividendCurrency: "CNY",
			TTMDividend: "93340698687.18", TTMUpdatedQuarter: "2026Q3",
			PhysicalJSON:  json.RawMessage(`{"unitName":"桶油气当量","shortUnit":"桶","totalOutput":1790000000}`),
			AdmissionNote: "国内最大油气生产商 · 经营现金流强劲 · 分红率超 50%",
			IsCashCow:     true,
		},
		{
			ID: "midea", Code: "000333.SZ", Name: "美的集团", Alias: "家电科技工厂",
			Sector: consts.SectorIndustry, SubSector: consts.SubSectorSmartMfg,
			TotalShares: 7630380988, ReportCurrency: "CNY",
			TTMRevenue: "462873360000.00", TTMGrossMargin: strPtr("0.2640"),
			TTMROIC: strPtr("0.1236"), TTMROE: strPtr("0.1970"),
			TTMNetProfit: "47455399000.00", TTMFreeCashFlow: strPtr("26928249000.00"),
			TTMOwnerEarnings: "26928249000.00", DividendCurrency: "CNY",
			TTMDividend: "32746258340.60", TTMUpdatedQuarter: "2026Q3",
			EmployeeCnt:   u32Ptr(198570),
			PhysicalJSON:  json.RawMessage(`{"unitName":"台美的空调","shortUnit":"台","totalOutput":71830000}`),
			AdmissionNote: "连续 10+ 年高比例分红 · 持续大额回购注销 · FCF 充沛",
			IsCashCow:     true,
		},
		{
			ID: "gree", Code: "000651.SZ", Name: "格力电器", Alias: "珠海空调制造厂",
			Sector: consts.SectorIndustry, SubSector: consts.SubSectorSmartMfg,
			TotalShares: 5601405741, ReportCurrency: "CNY",
			TTMRevenue: "160009082519.63", TTMGrossMargin: strPtr("0.2909"),
			TTMROIC: strPtr("0.1107"), TTMROE: strPtr("0.2030"),
			TTMNetProfit: "24815582042.78", TTMFreeCashFlow: strPtr("23226141002.20"),
			TTMOwnerEarnings: "23226141002.20", DividendCurrency: "CNY",
			TTMDividend: "16804217223.00", TTMUpdatedQuarter: "2026Q3",
			PhysicalJSON:  json.RawMessage(`{"unitName":"台格力空调","shortUnit":"台","totalOutput":42000000}`),
			AdmissionNote: "长期高股息标杆 · 多次大手笔回购注销 · 现金储备厚",
			IsCashCow:     true,
		},
		{
			ID: "haier", Code: "600690.SH", Name: "海尔智家", Alias: "青岛全球白电厂",
			Sector: consts.SectorIndustry, SubSector: consts.SubSectorSmartMfg,
			TotalShares: 9377629650, ReportCurrency: "CNY",
			TTMRevenue: "290112405389.53", TTMGrossMargin: strPtr("0.2662"),
			TTMROIC: strPtr("0.1263"), TTMROE: strPtr("0.1698"),
			TTMNetProfit: "17178763751.48", TTMFreeCashFlow: strPtr("9482986099.25"),
			TTMOwnerEarnings: "9482986099.25", DividendCurrency: "CNY",
			TTMDividend: "8360250609.27", TTMUpdatedQuarter: "2026Q3",
			PhysicalJSON:  json.RawMessage(`{"unitName":"台海尔冰洗家电","shortUnit":"台","totalOutput":65000000}`),
			AdmissionNote: "全球白电出海龙头 · 持续提升分红率与回购",
			IsCashCow:     true,
		},
		{
			ID: "fuyao", Code: "600660.SH", Name: "福耀玻璃", Alias: "全球汽车玻璃厂",
			Sector: consts.SectorIndustry, SubSector: consts.SubSectorAutoMfg,
			TotalShares: 2609743532, ReportCurrency: "CNY",
			TTMRevenue: "46608319522.00", TTMGrossMargin: strPtr("0.3815"),
			TTMROIC: strPtr("0.1668"), TTMROE: strPtr("0.2556"),
			TTMNetProfit: "8254930435.00", TTMFreeCashFlow: strPtr("4918175914.00"),
			TTMOwnerEarnings: "4918175914.00", DividendCurrency: "CNY",
			TTMDividend: "5741435770.40", TTMUpdatedQuarter: "2026Q3",
			PhysicalJSON:  json.RawMessage(`{"unitName":"平方米汽车玻璃","shortUnit":"平米","totalOutput":155000000}`),
			AdmissionNote: "全球汽车玻璃市占率第一 · 连续 20+ 年高比例分红",
			IsCashCow:     true,
		},
		{
			ID: "cypc", Code: "600900.SH", Name: "长江电力", Alias: "三峡梯级水电站",
			Sector: consts.SectorUtility, SubSector: consts.SubSectorHydropower,
			TotalShares: 24468217716, ReportCurrency: "CNY",
			TTMRevenue: "83556869408.73", TTMGrossMargin: strPtr("0.6072"),
			TTMROIC: strPtr("0.0847"), TTMROE: strPtr("0.1590"),
			TTMNetProfit: "32653763204.87", TTMFreeCashFlow: strPtr("42004766778.08"),
			TTMOwnerEarnings: "42004766778.08", DividendCurrency: "CNY",
			TTMDividend: "24468217716.00", TTMUpdatedQuarter: "2026Q3",
			EmployeeCnt:   u32Ptr(4850),
			PhysicalJSON:  json.RawMessage(`{"unitName":"度清洁水电","shortUnit":"度","totalOutput":295000000000}`),
			AdmissionNote: "章程承诺分红率 >= 70% · 永续类公用事业现金流",
			IsCashCow:     true,
		},
		{
			ID: "cmcc", Code: "600941.SH", Name: "中国移动", Alias: "国民通信基站网",
			Sector: consts.SectorTech, SubSector: consts.SubSectorTelecom,
			TotalShares: 21690937654, ReportCurrency: "CNY",
			TTMRevenue: "1035816000000.00", TTMGrossMargin: strPtr("0.2734"),
			TTMROIC: strPtr("0.0920"), TTMROE: strPtr("0.0990"),
			TTMNetProfit: "127940000000.00", TTMFreeCashFlow: strPtr("114033000000.00"),
			TTMOwnerEarnings: "114033000000.00", DividendCurrency: "CNY",
			TTMDividend: "102164981463.95", TTMUpdatedQuarter: "2026Q3",
			PhysicalJSON:  json.RawMessage(`{"unitName":"位移动通信用户","shortUnit":"位用户","totalOutput":1004000000}`),
			AdmissionNote: "10 亿级通信基建现金牛 · 承诺分红率提升至 75%+",
			IsCashCow:     true,
		},
		{
			ID: "ctcc", Code: "601728.SH", Name: "中国电信", Alias: "云网宽带基建网",
			Sector: consts.SectorTech, SubSector: consts.SubSectorTelecom,
			TotalShares: 91507138699, ReportCurrency: "CNY",
			TTMRevenue: "509754564594.78", TTMGrossMargin: strPtr("0.2836"),
			TTMROIC: strPtr("0.0646"), TTMROE: strPtr("0.0720"),
			TTMNetProfit: "28618872826.12", TTMFreeCashFlow: strPtr("62649772525.99"),
			TTMOwnerEarnings: "62649772525.99", DividendCurrency: "CNY",
			TTMDividend: "23004894668.93", TTMUpdatedQuarter: "2026Q3",
			PhysicalJSON:  json.RawMessage(`{"unitName":"位宽带与移动用户","shortUnit":"位用户","totalOutput":620000000}`),
			AdmissionNote: "全国固网宽带与天翼云龙头 · 承诺分红率达 75%+",
			IsCashCow:     true,
		},
		{
			ID: "focus_media", Code: "002027.SZ", Name: "分众传媒", Alias: "城市电梯媒体印钞机",
			Sector: consts.SectorTech, SubSector: consts.SubSectorMediaPub,
			TotalShares: 14442199726, ReportCurrency: "CNY",
			TTMRevenue: "12336610424.27", TTMGrossMargin: strPtr("0.7064"),
			TTMROIC: strPtr("0.1546"), TTMROE: strPtr("0.1828"),
			TTMNetProfit: "3181517920.53", TTMFreeCashFlow: strPtr("7232419893.55"),
			TTMOwnerEarnings: "7232419893.55", DividendCurrency: "CNY",
			TTMDividend: "3466127934.24", TTMUpdatedQuarter: "2026Q3",
			PhysicalJSON:  json.RawMessage(`{"unitName":"块核心楼宇媒体屏","shortUnit":"块","totalOutput":3100000}`),
			AdmissionNote: "电梯媒体绝对垄断 · 极低资本开支 · 分红率常年 80%–100%",
			IsCashCow:     true,
		},
		{
			ID: "yunnan_baiyao", Code: "000538.SZ", Name: "云南白药", Alias: "百年国药护城河",
			Sector: consts.SectorPharma, SubSector: consts.SubSectorPharma,
			TotalShares: 1784262603, ReportCurrency: "CNY",
			TTMRevenue: "42789848196.83", TTMGrossMargin: strPtr("0.2883"),
			TTMROIC: strPtr("0.1278"), TTMROE: strPtr("0.1302"),
			TTMNetProfit: "5198720500.64", TTMFreeCashFlow: strPtr("4484050303.72"),
			TTMOwnerEarnings: "4484050303.72", DividendCurrency: "CNY",
			TTMDividend: "2824487700.55", TTMUpdatedQuarter: "2026Q3",
			PhysicalJSON:  json.RawMessage(`{"unitName":"支白药牙膏与国药","shortUnit":"支","totalOutput":520000000}`),
			AdmissionNote: "国家保密配方护城河 · 常年高比例现金分红（>80%）",
			IsCashCow:     true,
		},
		{
			ID: "mindray", Code: "300760.SZ", Name: "迈瑞医疗", Alias: "中国医疗器械旗舰",
			Sector: consts.SectorPharma, SubSector: consts.SubSectorMedDevice,
			TotalShares: 1211799431, ReportCurrency: "CNY",
			TTMRevenue: "34545559533.00", TTMGrossMargin: strPtr("0.5965"),
			TTMROIC: strPtr("0.1894"), TTMROE: strPtr("0.2158"),
			TTMNetProfit: "7749908333.00", TTMFreeCashFlow: strPtr("9086571971.00"),
			TTMOwnerEarnings: "9086571971.00", DividendCurrency: "CNY",
			TTMDividend: "5078441078.17", TTMUpdatedQuarter: "2026Q3",
			PhysicalJSON:  json.RawMessage(`{"unitName":"台高端医疗设备","shortUnit":"台","totalOutput":220000}`),
			AdmissionNote: "全球医疗器械平台型龙头 · 高毛利高 ROE · 一年多次高额分红",
			IsCashCow:     true,
		},
		{
			ID: "zijin", Code: "601899.SH", Name: "紫金矿业", Alias: "全球金铜超级矿山",
			Sector: consts.SectorMaterial, SubSector: consts.SubSectorMetalsMining,
			TotalShares: 26589733140, ReportCurrency: "CNY",
			TTMRevenue: "378332285134.00", TTMGrossMargin: strPtr("0.3763"),
			TTMROIC: strPtr("0.1762"), TTMROE: strPtr("0.3304"),
			TTMNetProfit: "71439378898.00", TTMFreeCashFlow: strPtr("72826661622.00"),
			TTMOwnerEarnings: "72826661622.00", DividendCurrency: "CNY",
			TTMDividend: "21272571697.60", TTMUpdatedQuarter: "2026Q3",
			PhysicalJSON:  json.RawMessage(`{"unitName":"克矿产黄金","shortUnit":"克","totalOutput":89577000}`),
			AdmissionNote: "全球矿产铜金巨头 · 逆周期扩产能力强 · 现金分红持续创新高",
			IsCashCow:     true,
		},
		{
			ID: "wanhua", Code: "600309.SH", Name: "万华化学", Alias: "全球聚氨酯化工巨擘",
			Sector: consts.SectorMaterial, SubSector: consts.SubSectorMaterials,
			TotalShares: 3130471626, ReportCurrency: "CNY",
			TTMRevenue: "244875473851.30", TTMGrossMargin: strPtr("0.1589"),
			TTMROIC: strPtr("0.0728"), TTMROE: strPtr("0.1244"),
			TTMNetProfit: "19027891142.27", TTMFreeCashFlow: strPtr("16187242709.89"),
			TTMOwnerEarnings: "16187242709.89", DividendCurrency: "CNY",
			TTMDividend: "6448771549.56", TTMUpdatedQuarter: "2026Q3",
			PhysicalJSON:  json.RawMessage(`{"unitName":"吨聚氨酯化工新材","shortUnit":"吨","totalOutput":5600000}`),
			AdmissionNote: "全球 MDI 绝对龙头 · 研发与一体化壁垒深厚 · 长期稳定分红",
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
