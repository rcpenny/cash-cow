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

// UserGroupState 与前端 PersistedGroupData 严格对齐
type UserGroupState struct {
	OpenID           string            `json:"openId"`
	Order            []string          `json:"order"`
	Holdings         map[string]int64  `json:"holdings"`
	PurchasedBatches int               `json:"purchasedBatches"`
	PunchHistory     []PunchRecord     `json:"punchHistory"`
	UpdatedAt        string            `json:"updatedAt"`
	PunchCard        *PunchCardSummary `json:"punchCard,omitempty"`
}

type CompanyMeta struct {
	ID   string
	Code string
	Name string
}

var CatalogMeta = map[string]CompanyMeta{
	"moutai":    {ID: "moutai", Code: "600519.SH", Name: "贵州茅台"},
	"wuliangye": {ID: "wuliangye", Code: "000858.SZ", Name: "五粮液"},
	"cmb":       {ID: "cmb", Code: "600036.SH", Name: "招商银行"},
	"midea":     {ID: "midea", Code: "000333.SZ", Name: "美的集团"},
	"cypc":      {ID: "cypc", Code: "600900.SH", Name: "长江电力"},
	"shenhua":   {ID: "shenhua", Code: "601088.SH", Name: "中国神华"},
	"tencent":   {ID: "tencent", Code: "00700.HK", Name: "腾讯控股"},
	"yili":      {ID: "yili", Code: "600887.SH", Name: "伊利股份"},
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
	if st.PunchHistory == nil {
		st.PunchHistory = []PunchRecord{}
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
	cp.PunchHistory = append([]PunchRecord{}, st.PunchHistory...)
	NormalizeState(&cp)
	return &cp
}

// EmptyUserState 初始化 0 持仓、4 免费孔的空白打孔卡状态
func EmptyUserState(openID, now string) *UserGroupState {
	st := &UserGroupState{
		OpenID:           openID,
		Order:            []string{},
		Holdings:         map[string]int64{},
		PurchasedBatches: 0,
		PunchHistory:     []PunchRecord{},
		UpdatedAt:        now,
	}
	NormalizeState(st)
	return st
}
