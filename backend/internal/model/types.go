package model

type PunchRecord struct {
	CompanyID string `json:"companyId"`
	Code      string `json:"code"`
	Name      string `json:"name"`
	Date      string `json:"date"`
	PunchedAt string `json:"punchedAt,omitempty"`
	Reason    string `json:"reason,omitempty"`
	Active    bool   `json:"active"`
}

type TripState struct {
	CompanyID  string `json:"companyId"`
	Note       string `json:"note"`
	DepartedAt string `json:"departedAt"`
	Charm      string `json:"charm,omitempty"`
}

type CollectedPostcard struct {
	UID        string `json:"uid"`
	TemplateID string `json:"templateId"`
	ReceivedAt string `json:"receivedAt"`
	IsNew      bool   `json:"isNew"`
	CharmUsed  string `json:"charmUsed,omitempty"`
}

type LifeBill struct {
	ID            string `json:"id"`
	Title         string `json:"title"`
	Emoji         string `json:"emoji"`
	AnnualAmount  int64  `json:"annualAmount"`
	PaidAmount    int64  `json:"paidAmount"`
	PaidByCompany string `json:"paidByCompany,omitempty"`
}

// UserGroupState 与前端 PersistedGroupData 严格对齐
type UserGroupState struct {
	OpenID           string                `json:"openId"`
	Order            []string              `json:"order"`
	Holdings         map[string]int64      `json:"holdings"`
	SignedChecks     []string              `json:"signedChecks"`
	SignedBuybacks   []string              `json:"signedBuybacks"`
	ReadEvents       []string              `json:"readEvents"`
	PurchasedBatches int                   `json:"purchasedBatches"`
	PunchHistory     []PunchRecord         `json:"punchHistory"`
	AwayMap          map[string]TripState  `json:"awayMap"`
	Postcards        []CollectedPostcard   `json:"postcards"`
	VaultSpent       int64                 `json:"vaultSpent"`
	LifeBills        []LifeBill            `json:"lifeBills"`
	UpdatedAt        string                `json:"updatedAt"`
}

type CompanyMeta struct {
	ID            string
	Code          string
	Name          string
	DemoAddShares int64
}

var CatalogMeta = map[string]CompanyMeta{
	"moutai":    {ID: "moutai", Code: "600519.SH", Name: "贵州茅台", DemoAddShares: 900},
	"wuliangye": {ID: "wuliangye", Code: "000858.SZ", Name: "五粮液", DemoAddShares: 5000},
	"cmb":       {ID: "cmb", Code: "600036.SH", Name: "招商银行", DemoAddShares: 15000},
	"midea":     {ID: "midea", Code: "000333.SZ", Name: "美的集团", DemoAddShares: 3000},
	"cypc":      {ID: "cypc", Code: "600900.SH", Name: "长江电力", DemoAddShares: 10000},
	"shenhua":   {ID: "shenhua", Code: "601088.SH", Name: "中国神华", DemoAddShares: 5000},
	"tencent":   {ID: "tencent", Code: "00700.HK", Name: "腾讯控股", DemoAddShares: 500},
	"yili":      {ID: "yili", Code: "600887.SH", Name: "伊利股份", DemoAddShares: 3000},
}

func DefaultUserState(openID, now string) *UserGroupState {
	return &UserGroupState{
		OpenID: openID,
		Order:  []string{"moutai", "wuliangye", "cmb", "midea"},
		Holdings: map[string]int64{
			"moutai":    900,
			"wuliangye": 5000,
			"cmb":       15000,
			"midea":     3000,
			"cypc":      0,
			"shenhua":   0,
			"tencent":   0,
			"yili":      0,
		},
		SignedChecks:     []string{},
		SignedBuybacks:   []string{},
		ReadEvents:       []string{},
		PurchasedBatches: 0,
		PunchHistory: []PunchRecord{
			{CompanyID: "moutai", Code: "600519.SH", Name: "贵州茅台", Date: "2025-01-01", PunchedAt: "2025-01-01T09:30:00+08:00", Reason: "赤水河稀缺产区与顶级现金流，准备拿十年。", Active: true},
			{CompanyID: "wuliangye", Code: "000858.SZ", Name: "五粮液", Date: "2025-01-01", PunchedAt: "2025-01-01T09:31:00+08:00", Reason: "浓香龙头分红稳健，估值合理。", Active: true},
			{CompanyID: "cmb", Code: "600036.SH", Name: "招商银行", Date: "2025-01-01", PunchedAt: "2025-01-01T09:32:00+08:00", Reason: "零售之王，高分红率持续回报股东。", Active: true},
			{CompanyID: "midea", Code: "000333.SZ", Name: "美的集团", Date: "2025-01-01", PunchedAt: "2025-01-01T09:33:00+08:00", Reason: "全球制造效率标杆，分红回购两手抓。", Active: true},
		},
		AwayMap: map[string]TripState{
			"midea": {
				CompanyID:  "midea",
				Note:       "今年夏天太热，我去顺德码头催一批空调货柜发货！",
				DepartedAt: "今天 09:30",
				Charm:      "ticket",
			},
		},
		Postcards: []CollectedPostcard{
			{
				UID:        "init-pc-1",
				TemplateID: "pc-moutai-chongyang",
				ReceivedAt: "2026-12-10",
				IsNew:      true,
				CharmUsed:  "草根调研本",
			},
		},
		VaultSpent: 0,
		LifeBills: []LifeBill{
			{ID: "bill-coffee", Title: "全年咖啡与鲜奶自由", Emoji: "☕", AnnualAmount: 3600, PaidAmount: 0},
			{ID: "bill-utility", Title: "家庭水电燃气物业费", Emoji: "💡", AnnualAmount: 9600, PaidAmount: 0},
			{ID: "bill-travel", Title: "全家年度度假旅行", Emoji: "✈️", AnnualAmount: 25000, PaidAmount: 0},
			{ID: "bill-rent", Title: "年度居住补贴（房租/月供）", Emoji: "🏡", AnnualAmount: 48000, PaidAmount: 0},
		},
		UpdatedAt: now,
	}
}

func EmptyUserState(openID, now string) *UserGroupState {
	return &UserGroupState{
		OpenID: openID,
		Order:  []string{},
		Holdings: map[string]int64{
			"moutai":    0,
			"wuliangye": 0,
			"cmb":       0,
			"midea":     0,
			"cypc":      0,
			"shenhua":   0,
			"tencent":   0,
			"yili":      0,
		},
		SignedChecks:     []string{},
		SignedBuybacks:   []string{},
		ReadEvents:       []string{},
		PurchasedBatches: 0,
		PunchHistory:     []PunchRecord{},
		AwayMap:          map[string]TripState{},
		Postcards:        []CollectedPostcard{},
		VaultSpent:       0,
		LifeBills: []LifeBill{
			{ID: "bill-coffee", Title: "全年咖啡与鲜奶自由", Emoji: "☕", AnnualAmount: 3600, PaidAmount: 0},
			{ID: "bill-utility", Title: "家庭水电燃气物业费", Emoji: "💡", AnnualAmount: 9600, PaidAmount: 0},
			{ID: "bill-travel", Title: "全家年度度假旅行", Emoji: "✈️", AnnualAmount: 25000, PaidAmount: 0},
			{ID: "bill-rent", Title: "年度居住补贴（房租/月供）", Emoji: "🏡", AnnualAmount: 48000, PaidAmount: 0},
		},
		UpdatedAt: now,
	}
}
