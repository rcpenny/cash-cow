package summary

import (
	"bytes"
	"encoding/json"
	"fmt"
	"math/big"
	"sort"
	"strings"

	"cashcow-backend/internal/domain/consts"
	"cashcow-backend/internal/model"
)

const secondsPerYear = 365 * 24 * 3600

// HoldingGroupSummaryResponse 是 GET /api/v1/holdings/summary 的响应体。
type HoldingGroupSummaryResponse struct {
	BaseCurrency    string                `json:"baseCurrency"`
	CompanyCount    int                   `json:"companyCount"`
	GroupStartedAt  string                `json:"groupStartedAt"`
	HoldingDays     int                   `json:"holdingDays"`
	FXRates         map[string]string     `json:"fxRates"`
	Summary         GroupFinancialSummary `json:"summary"`
	SectorBreakdown []SectorBreakdownItem `json:"sectorBreakdown"`
	Holdings        []HoldingItem         `json:"holdings"`
}

// GroupFinancialSummary 集团本位币（CNY）合并财务指标（所有数字保留 2 位小数）。
type GroupFinancialSummary struct {
	TotalRevenueCNY       string  `json:"totalRevenueCny"`
	TotalGrossProfitCNY   string  `json:"totalGrossProfitCny"`
	TotalNetProfitCNY     string  `json:"totalNetProfitCny"`
	TotalOwnerEarningsCNY string  `json:"totalOwnerEarningsCny"`
	TotalDividendCNY      string  `json:"totalDividendCny"`
	MonthlyDividendCNY    string  `json:"monthlyDividendCny"`
	GrossMarginPct        *string `json:"grossMarginPct"`
	NetMarginPct          *string `json:"netMarginPct"`
	PayoutRatioPct        *string `json:"payoutRatioPct"`
}

// SectorBreakdownItem 按大类行业聚合的公司数分布。
type SectorBreakdownItem struct {
	Sector       consts.Sector `json:"sector"`
	SectorName   string        `json:"sectorName"`
	CompanyCount int           `json:"companyCount"`
}

// HoldingItem 单家公司的穿透财务明细（公司原币 + 集团 CNY 折算）。
type HoldingItem struct {
	CompanyID        string           `json:"companyId"`
	Code             string           `json:"code"`
	Name             string           `json:"name"`
	Alias            string           `json:"alias"`
	Sector           consts.Sector    `json:"sector"`
	SectorName       string           `json:"sectorName"`
	SubSector        consts.SubSector `json:"subSector"`
	SubSectorName    string           `json:"subSectorName"`
	IsCashCow        bool             `json:"isCashCow"`
	Shares           uint64           `json:"shares"`
	TotalShares      uint64           `json:"totalShares"`
	Per100M          string           `json:"per100M"`
	ReportCurrency   string           `json:"reportCurrency"`
	Revenue          string           `json:"revenue"`
	GrossMarginPct   *string          `json:"grossMarginPct"`
	ROICPct          *string          `json:"roicPct"`
	ROEPct           *string          `json:"roePct"`
	PayoutRatioPct   *string          `json:"payoutRatioPct"`
	GrossProfit      *string          `json:"grossProfit"`
	NetProfit        string           `json:"netProfit"`
	FreeCashFlow     *string          `json:"freeCashFlow"`
	OwnerEarnings    string           `json:"ownerEarnings"`
	DividendCurrency string           `json:"dividendCurrency"`
	Dividend         string           `json:"dividend"`
	RevenueCNY       string           `json:"revenueCny"`
	NetProfitCNY     string           `json:"netProfitCny"`
	OwnerEarningsCNY string           `json:"ownerEarningsCny"`
	DividendCNY      string           `json:"dividendCny"`
	ExclusiveSeconds string           `json:"exclusiveSeconds"`
	PhysicalVal      *string          `json:"physicalVal"`
	PhysicalJSON     json.RawMessage  `json:"physicalJson"`

	dividendCNYRat *big.Rat
}

func parseRat(s string) (*big.Rat, error) {
	r, ok := new(big.Rat).SetString(s)
	if !ok {
		return nil, fmt.Errorf("invalid decimal value %q", s)
	}
	return r, nil
}

func parsePhysicalTotalOutput(raw json.RawMessage) *big.Rat {
	if len(raw) == 0 {
		return nil
	}
	var payload struct {
		TotalOutput json.Number `json:"totalOutput"`
	}
	dec := json.NewDecoder(bytes.NewReader(raw))
	dec.UseNumber()
	if err := dec.Decode(&payload); err != nil || payload.TotalOutput == "" {
		return nil
	}
	r, ok := new(big.Rat).SetString(payload.TotalOutput.String())
	if !ok {
		return nil
	}
	return r
}

func strPtr(s string) *string { return &s }

// Calculate 按 4 张核心表口径计算单公司穿透与集团 CNY 汇总。
func Calculate(
	holdings map[string]uint64,
	companies []model.Company,
	fxRates []model.FXRate,
	groupStartedAt string,
	holdingDays int,
) (*HoldingGroupSummaryResponse, error) {
	if holdingDays < 1 {
		holdingDays = 1
	}

	companyMap := make(map[string]model.Company, len(companies))
	for _, c := range companies {
		companyMap[c.ID] = c
	}

	fxRatMap := map[string]*big.Rat{
		"CNY": big.NewRat(1, 1),
	}
	fxDisplay := make(map[string]string, len(fxRates))
	for _, fx := range fxRates {
		ccy := strings.ToUpper(strings.TrimSpace(fx.Currency))
		r, err := parseRat(fx.RateToCNY)
		if err != nil {
			return nil, fmt.Errorf("fx rate %s: %w", ccy, err)
		}
		if r.Sign() <= 0 {
			return nil, fmt.Errorf("fx rate %s must be positive, got %q", ccy, fx.RateToCNY)
		}
		fxRatMap[ccy] = r
		fxDisplay[ccy] = fx.RateToCNY
	}

	getFX := func(ccy string) (*big.Rat, error) {
		r, ok := fxRatMap[strings.ToUpper(strings.TrimSpace(ccy))]
		if !ok {
			return nil, fmt.Errorf("missing fx rate for currency %q", ccy)
		}
		return r, nil
	}

	hundred := big.NewRat(100, 1)
	hundredMillion := big.NewRat(100_000_000, 1)
	yearSeconds := big.NewRat(secondsPerYear, 1)
	twelve := big.NewRat(12, 1)

	totalRevCNY := new(big.Rat)
	totalNonFinRevCNY := new(big.Rat)
	totalGrossProfitCNY := new(big.Rat)
	totalNetProfitCNY := new(big.Rat)
	totalOwnerEarningsCNY := new(big.Rat)
	totalDividendCNY := new(big.Rat)

	sectorCounts := make(map[consts.Sector]int)
	items := make([]HoldingItem, 0, len(holdings))

	for companyID, shares := range holdings {
		if shares == 0 {
			continue
		}
		c, ok := companyMap[companyID]
		if !ok {
			return nil, fmt.Errorf("unknown companyId %q", companyID)
		}
		if c.TotalShares == 0 {
			return nil, fmt.Errorf("company %q has zero total_shares", companyID)
		}

		reportFX, err := getFX(c.ReportCurrency)
		if err != nil {
			return nil, err
		}
		divFX, err := getFX(c.DividendCurrency)
		if err != nil {
			return nil, err
		}

		ratio := new(big.Rat).SetFrac(
			new(big.Int).SetUint64(shares),
			new(big.Int).SetUint64(c.TotalShares),
		)

		ttmRev, err := parseRat(c.TTMRevenue)
		if err != nil {
			return nil, fmt.Errorf("%s ttm_revenue: %w", companyID, err)
		}
		ttmNet, err := parseRat(c.TTMNetProfit)
		if err != nil {
			return nil, fmt.Errorf("%s ttm_net_profit: %w", companyID, err)
		}
		ttmOwner, err := parseRat(c.TTMOwnerEarnings)
		if err != nil {
			return nil, fmt.Errorf("%s ttm_owner_earnings: %w", companyID, err)
		}
		ttmDiv, err := parseRat(c.TTMDividend)
		if err != nil {
			return nil, fmt.Errorf("%s ttm_dividend: %w", companyID, err)
		}

		rev := new(big.Rat).Mul(ttmRev, ratio)
		netProfit := new(big.Rat).Mul(ttmNet, ratio)
		ownerEarnings := new(big.Rat).Mul(ttmOwner, ratio)
		dividend := new(big.Rat).Mul(ttmDiv, ratio)

		revCNY := new(big.Rat).Mul(rev, reportFX)
		netProfitCNY := new(big.Rat).Mul(netProfit, reportFX)
		ownerEarningsCNY := new(big.Rat).Mul(ownerEarnings, reportFX)
		dividendCNY := new(big.Rat).Mul(dividend, divFX)

		totalRevCNY.Add(totalRevCNY, revCNY)
		totalNetProfitCNY.Add(totalNetProfitCNY, netProfitCNY)
		totalOwnerEarningsCNY.Add(totalOwnerEarningsCNY, ownerEarningsCNY)
		totalDividendCNY.Add(totalDividendCNY, dividendCNY)

		var grossMarginPctStr *string
		var grossProfitStr *string
		if c.TTMGrossMargin != nil {
			gm, err := parseRat(*c.TTMGrossMargin)
			if err != nil {
				return nil, fmt.Errorf("%s ttm_gross_margin: %w", companyID, err)
			}
			gp := new(big.Rat).Mul(rev, gm)
			gpCNY := new(big.Rat).Mul(revCNY, gm)
			totalGrossProfitCNY.Add(totalGrossProfitCNY, gpCNY)
			totalNonFinRevCNY.Add(totalNonFinRevCNY, revCNY)

			grossMarginPctStr = strPtr(new(big.Rat).Mul(gm, hundred).FloatString(2))
			grossProfitStr = strPtr(gp.FloatString(2))
		}

		var roicPctStr *string
		if c.TTMROIC != nil {
			roic, err := parseRat(*c.TTMROIC)
			if err != nil {
				return nil, fmt.Errorf("%s ttm_roic: %w", companyID, err)
			}
			roicPctStr = strPtr(new(big.Rat).Mul(roic, hundred).FloatString(1))
		}

		var roePctStr *string
		if c.TTMROE != nil {
			roe, err := parseRat(*c.TTMROE)
			if err != nil {
				return nil, fmt.Errorf("%s ttm_roe: %w", companyID, err)
			}
			roePctStr = strPtr(new(big.Rat).Mul(roe, hundred).FloatString(1))
		}

		var payoutRatioPctStr *string
		if netProfitCNY.Sign() > 0 {
			pr := new(big.Rat).Quo(dividendCNY, netProfitCNY)
			payoutRatioPctStr = strPtr(new(big.Rat).Mul(pr, hundred).FloatString(0))
		}

		var fcfStr *string
		if c.TTMFreeCashFlow != nil {
			ttmFCF, err := parseRat(*c.TTMFreeCashFlow)
			if err != nil {
				return nil, fmt.Errorf("%s ttm_free_cash_flow: %w", companyID, err)
			}
			fcf := new(big.Rat).Mul(ttmFCF, ratio)
			fcfStr = strPtr(fcf.FloatString(2))
		}

		var physicalValStr *string
		if totalOut := parsePhysicalTotalOutput(c.PhysicalJSON); totalOut != nil {
			pv := new(big.Rat).Mul(totalOut, ratio)
			physicalValStr = strPtr(pv.FloatString(2))
		}

		per100M := new(big.Rat).Mul(ratio, hundredMillion)
		exclSec := new(big.Rat).Mul(yearSeconds, ratio)

		sectorCounts[c.Sector]++
		items = append(items, HoldingItem{
			CompanyID:        c.ID,
			Code:             c.Code,
			Name:             c.Name,
			Alias:            c.Alias,
			Sector:           c.Sector,
			SectorName:       c.Sector.Name(),
			SubSector:        c.SubSector,
			SubSectorName:    c.SubSector.Name(),
			IsCashCow:        c.IsCashCow,
			Shares:           shares,
			TotalShares:      c.TotalShares,
			Per100M:          per100M.FloatString(2),
			ReportCurrency:   c.ReportCurrency,
			Revenue:          rev.FloatString(2),
			GrossMarginPct:   grossMarginPctStr,
			ROICPct:          roicPctStr,
			ROEPct:           roePctStr,
			PayoutRatioPct:   payoutRatioPctStr,
			GrossProfit:      grossProfitStr,
			NetProfit:        netProfit.FloatString(2),
			FreeCashFlow:     fcfStr,
			OwnerEarnings:    ownerEarnings.FloatString(2),
			DividendCurrency: c.DividendCurrency,
			Dividend:         dividend.FloatString(2),
			RevenueCNY:       revCNY.FloatString(2),
			NetProfitCNY:     netProfitCNY.FloatString(2),
			OwnerEarningsCNY: ownerEarningsCNY.FloatString(2),
			DividendCNY:      dividendCNY.FloatString(2),
			ExclusiveSeconds: exclSec.FloatString(2),
			PhysicalVal:      physicalValStr,
			PhysicalJSON:     c.PhysicalJSON,
			dividendCNYRat:   dividendCNY,
		})
	}

	sort.Slice(items, func(i, j int) bool {
		cmp := items[i].dividendCNYRat.Cmp(items[j].dividendCNYRat)
		if cmp != 0 {
			return cmp > 0
		}
		return items[i].CompanyID < items[j].CompanyID
	})

	breakdown := make([]SectorBreakdownItem, 0, len(sectorCounts))
	for sec, cnt := range sectorCounts {
		breakdown = append(breakdown, SectorBreakdownItem{
			Sector:       sec,
			SectorName:   sec.Name(),
			CompanyCount: cnt,
		})
	}
	sort.Slice(breakdown, func(i, j int) bool {
		if breakdown[i].CompanyCount != breakdown[j].CompanyCount {
			return breakdown[i].CompanyCount > breakdown[j].CompanyCount
		}
		return breakdown[i].Sector < breakdown[j].Sector
	})

	monthlyDivCNY := new(big.Rat).Quo(totalDividendCNY, twelve)

	var grossMarginPct *string
	if totalNonFinRevCNY.Sign() > 0 {
		gm := new(big.Rat).Quo(totalGrossProfitCNY, totalNonFinRevCNY)
		grossMarginPct = strPtr(gm.Mul(gm, hundred).FloatString(2))
	}

	var netMarginPct *string
	if totalRevCNY.Sign() > 0 {
		nm := new(big.Rat).Quo(totalNetProfitCNY, totalRevCNY)
		netMarginPct = strPtr(nm.Mul(nm, hundred).FloatString(2))
	}

	var payoutRatioPct *string
	if totalNetProfitCNY.Sign() > 0 {
		pr := new(big.Rat).Quo(totalDividendCNY, totalNetProfitCNY)
		payoutRatioPct = strPtr(pr.Mul(pr, hundred).FloatString(2))
	}

	return &HoldingGroupSummaryResponse{
		BaseCurrency:   "CNY",
		CompanyCount:   len(items),
		GroupStartedAt: groupStartedAt,
		HoldingDays:    holdingDays,
		FXRates:        fxDisplay,
		Summary: GroupFinancialSummary{
			TotalRevenueCNY:       totalRevCNY.FloatString(2),
			TotalGrossProfitCNY:   totalGrossProfitCNY.FloatString(2),
			TotalNetProfitCNY:     totalNetProfitCNY.FloatString(2),
			TotalOwnerEarningsCNY: totalOwnerEarningsCNY.FloatString(2),
			TotalDividendCNY:      totalDividendCNY.FloatString(2),
			MonthlyDividendCNY:    monthlyDivCNY.FloatString(2),
			GrossMarginPct:        grossMarginPct,
			NetMarginPct:          netMarginPct,
			PayoutRatioPct:        payoutRatioPct,
		},
		SectorBreakdown: breakdown,
		Holdings:        items,
	}, nil
}
