package model

const (
	MaxActiveSlots    = 20
	FreePunchSlots    = 4
	PackPunchSize     = 4
	PackPriceCNY      = 20
	UndoWindowSeconds = 10
	MaxBuyReasonRunes = 140
	MinPunchShares    = 100
)

type PunchRecord struct {
	HoleIndex    int    `json:"holeIndex"`
	CompanyID    string `json:"companyId"`
	Code         string `json:"code"`
	Name         string `json:"name"`
	Date         string `json:"date"`
	Active       bool   `json:"active"`
	BuyReason    string `json:"buyReason,omitempty"`
	PunchedAt    string `json:"punchedAt,omitempty"`
	UndoDeadline string `json:"undoDeadline,omitempty"`
	RemovedAt    string `json:"removedAt,omitempty"`
}

type PunchCardSummary struct {
	MaxActiveSlots     int    `json:"maxActiveSlots"`
	FreeSlots          int    `json:"freeSlots"`
	PackSize           int    `json:"packSize"`
	PackPriceCNY       int    `json:"packPriceCny"`
	UndoWindowSeconds  int    `json:"undoWindowSeconds"`
	ActiveCount        int    `json:"activeCount"`
	TotalPunchesUsed   int    `json:"totalPunchesUsed"`
	PurchasedBatches   int    `json:"purchasedBatches"`
	TotalPunchCapacity int    `json:"totalPunchCapacity"`
	CabinetSlotCap     int    `json:"cabinetSlotCap"`
	RemainingPunches   int    `json:"remainingPunches"`
	NeedsOnboarding    bool   `json:"needsOnboarding"`
	CanBuyPack         bool   `json:"canBuyPack"`
	BuyPackMode        string `json:"buyPackMode"`
}

type HoldingLog struct {
	ID          int64  `json:"id"`
	CompanyID   string `json:"companyId"`
	DeltaShares int64  `json:"deltaShares"`
	AfterShares int64  `json:"afterShares"`
	Source      string `json:"source"` // punch | manual | reinvest | remove | undo
	CreatedAt   string `json:"createdAt"`
}

type PunchOrder struct {
	OutTradeNo string `json:"outTradeNo"`
	OpenID     string `json:"openId"`
	Batches    int    `json:"batches"`
	PackMode   string `json:"packMode"`   // expand | refill
	AmountCNY  int    `json:"amountCny"`
	PayChannel string `json:"payChannel"` // wxpay_jsapi | mock
	Status     string `json:"status"`     // pending | paid | refunded
	WxTxID     string `json:"wxTxId,omitempty"`
	PaidAt     string `json:"paidAt,omitempty"`
	CreatedAt  string `json:"createdAt"`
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
	OpenID           string               `json:"openId"`
	Order            []string             `json:"order"`
	Holdings         map[string]int64     `json:"holdings"`
	SignedChecks     []string             `json:"signedChecks"`
	SignedBuybacks   []string             `json:"signedBuybacks"`
	ReadEvents       []string             `json:"readEvents"`
	PurchasedBatches int                  `json:"purchasedBatches"`
	PunchHistory     []PunchRecord        `json:"punchHistory"`
	HoldingLogs      []HoldingLog         `json:"holdingLogs,omitempty"`
	AwayMap          map[string]TripState `json:"awayMap"`
	Postcards        []CollectedPostcard  `json:"postcards"`
	VaultSpent       int64                `json:"vaultSpent"`
	LifeBills        []LifeBill           `json:"lifeBills"`
	UpdatedAt        string               `json:"updatedAt"`
	PunchCard        *PunchCardSummary    `json:"punchCard,omitempty"`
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

func ComputePunchCardSummary(st *UserGroupState) PunchCardSummary {
	activeCount := len(st.Order)
	totalPunchesUsed := len(st.PunchHistory)
	totalPunchCapacity := FreePunchSlots + st.PurchasedBatches*PackPunchSize
	cabinetSlotCap := totalPunchCapacity
	if cabinetSlotCap > MaxActiveSlots {
		cabinetSlotCap = MaxActiveSlots
	}
	remainingPunches := totalPunchCapacity - totalPunchesUsed
	if remainingPunches < 0 {
		remainingPunches = 0
	}
	needsOnboarding := activeCount == 0 && totalPunchesUsed == 0

	buyPackMode := "not_needed"
	if totalPunchCapacity < MaxActiveSlots {
		buyPackMode = "expand"
	} else if remainingPunches == 0 {
		buyPackMode = "refill"
	}
	canBuyPack := buyPackMode != "not_needed"

	return PunchCardSummary{
		MaxActiveSlots:     MaxActiveSlots,
		FreeSlots:          FreePunchSlots,
		PackSize:           PackPunchSize,
		PackPriceCNY:       PackPriceCNY,
		UndoWindowSeconds:  UndoWindowSeconds,
		ActiveCount:        activeCount,
		TotalPunchesUsed:   totalPunchesUsed,
		PurchasedBatches:   st.PurchasedBatches,
		TotalPunchCapacity: totalPunchCapacity,
		CabinetSlotCap:     cabinetSlotCap,
		RemainingPunches:   remainingPunches,
		NeedsOnboarding:    needsOnboarding,
		CanBuyPack:         canBuyPack,
		BuyPackMode:        buyPackMode,
	}
}

func NormalizeState(st *UserGroupState) {
	if st.Order == nil {
		st.Order = []string{}
	}
	if st.Holdings == nil {
		st.Holdings = map[string]int64{}
	}
	if st.SignedChecks == nil {
		st.SignedChecks = []string{}
	}
	if st.SignedBuybacks == nil {
		st.SignedBuybacks = []string{}
	}
	if st.ReadEvents == nil {
		st.ReadEvents = []string{}
	}
	if st.PunchHistory == nil {
		st.PunchHistory = []PunchRecord{}
	}
	if st.AwayMap == nil {
		st.AwayMap = map[string]TripState{}
	}
	if st.Postcards == nil {
		st.Postcards = []CollectedPostcard{}
	}
	if st.LifeBills == nil {
		st.LifeBills = []LifeBill{}
	}
	summary := ComputePunchCardSummary(st)
	st.PunchCard = &summary
}

func CloneUserState(st *UserGroupState) *UserGroupState {
	if st == nil {
		return nil
	}
	cp := *st
	cp.Order = append([]string{}, st.Order...)
	cp.Holdings = make(map[string]int64, len(st.Holdings))
	for k, v := range st.Holdings {
		cp.Holdings[k] = v
	}
	cp.SignedChecks = append([]string{}, st.SignedChecks...)
	cp.SignedBuybacks = append([]string{}, st.SignedBuybacks...)
	cp.ReadEvents = append([]string{}, st.ReadEvents...)
	cp.PunchHistory = append([]PunchRecord{}, st.PunchHistory...)
	if st.HoldingLogs != nil {
		cp.HoldingLogs = append([]HoldingLog{}, st.HoldingLogs...)
	}
	cp.AwayMap = make(map[string]TripState, len(st.AwayMap))
	for k, v := range st.AwayMap {
		cp.AwayMap[k] = v
	}
	cp.Postcards = append([]CollectedPostcard{}, st.Postcards...)
	cp.LifeBills = append([]LifeBill{}, st.LifeBills...)
	NormalizeState(&cp)
	return &cp
}

func defaultLifeBills() []LifeBill {
	return []LifeBill{
		{ID: "bill-coffee", Title: "全年咖啡与鲜奶自由", Emoji: "☕", AnnualAmount: 3600, PaidAmount: 0},
		{ID: "bill-utility", Title: "家庭水电燃气物业费", Emoji: "💡", AnnualAmount: 9600, PaidAmount: 0},
		{ID: "bill-travel", Title: "全家年度度假旅行", Emoji: "✈️", AnnualAmount: 25000, PaidAmount: 0},
		{ID: "bill-rent", Title: "年度居住补贴（房租/月供）", Emoji: "🏡", AnnualAmount: 48000, PaidAmount: 0},
	}
}

func DefaultUserState(openID, now string) *UserGroupState {
	st := &UserGroupState{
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
			{
				HoleIndex:    1,
				CompanyID:    "moutai",
				Code:         "600519.SH",
				Name:         "贵州茅台",
				Date:         "2025-01-01",
				Active:       true,
				BuyReason:    "赤水河核心产区护城河，长期自由现金流极强",
				PunchedAt:    "2025-01-01T00:00:00Z",
				UndoDeadline: "2025-01-01T00:00:10Z",
			},
			{
				HoleIndex:    2,
				CompanyID:    "wuliangye",
				Code:         "000858.SZ",
				Name:         "五粮液",
				Date:         "2025-01-01",
				Active:       true,
				BuyReason:    "浓香龙头品牌力稳固，分红率持续提升",
				PunchedAt:    "2025-01-01T00:00:00Z",
				UndoDeadline: "2025-01-01T00:00:10Z",
			},
			{
				HoleIndex:    3,
				CompanyID:    "cmb",
				Code:         "600036.SH",
				Name:         "招商银行",
				Date:         "2025-01-01",
				Active:       true,
				BuyReason:    "零售银行标杆，ROE 与分红回报兼顾",
				PunchedAt:    "2025-01-01T00:00:00Z",
				UndoDeadline: "2025-01-01T00:00:10Z",
			},
			{
				HoleIndex:    4,
				CompanyID:    "midea",
				Code:         "000333.SZ",
				Name:         "美的集团",
				Date:         "2025-01-01",
				Active:       true,
				BuyReason:    "全球家电制造效率领先，现金流扎实",
				PunchedAt:    "2025-01-01T00:00:00Z",
				UndoDeadline: "2025-01-01T00:00:10Z",
			},
		},
		HoldingLogs: []HoldingLog{},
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
		LifeBills:  defaultLifeBills(),
		UpdatedAt:  now,
	}
	NormalizeState(st)
	return st
}

// EmptyUserState 用于 0 持仓冷启动（第 1 孔仪式）
func EmptyUserState(openID, now string) *UserGroupState {
	st := &UserGroupState{
		OpenID:           openID,
		Order:            []string{},
		Holdings:         map[string]int64{},
		SignedChecks:     []string{},
		SignedBuybacks:   []string{},
		ReadEvents:       []string{},
		PurchasedBatches: 0,
		PunchHistory:     []PunchRecord{},
		HoldingLogs:      []HoldingLog{},
		AwayMap:          map[string]TripState{},
		Postcards:        []CollectedPostcard{},
		VaultSpent:       0,
		LifeBills:        defaultLifeBills(),
		UpdatedAt:        now,
	}
	NormalizeState(st)
	return st
}
