package summary

import (
	"testing"

	"cashcow-backend/internal/domain/consts"
	"cashcow-backend/internal/model"
)

func TestCalculateEmptyHoldings(t *testing.T) {
	resp, err := Calculate(map[string]uint64{}, model.DefaultCompanies(), model.DefaultFXRates(), "2026-12-18", 1)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if resp.CompanyCount != 0 || len(resp.Holdings) != 0 || len(resp.SectorBreakdown) != 0 {
		t.Fatalf("expected empty summary, got %+v", resp)
	}
	if resp.Summary.TotalRevenueCNY != "0.00" || resp.Summary.TotalDividendCNY != "0.00" {
		t.Fatalf("expected 0.00 totals, got %+v", resp.Summary)
	}
	if resp.Summary.GrossMarginPct != nil || resp.Summary.NetMarginPct != nil || resp.Summary.PayoutRatioPct != nil {
		t.Fatalf("expected nil ratios for empty holdings, got %+v", resp.Summary)
	}
}

func TestCalculateFinanceOnlyHoldings(t *testing.T) {
	resp, err := Calculate(
		map[string]uint64{"cmb": 15000},
		model.DefaultCompanies(),
		model.DefaultFXRates(),
		"2026-12-18",
		10,
	)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if resp.Summary.GrossMarginPct != nil {
		t.Fatalf("expected nil grossMarginPct for finance-only portfolio, got %v", *resp.Summary.GrossMarginPct)
	}
	if resp.Summary.TotalOwnerEarningsCNY != resp.Summary.TotalNetProfitCNY {
		t.Fatalf("expected finance owner earnings == net profit, got owner=%s net=%s",
			resp.Summary.TotalOwnerEarningsCNY, resp.Summary.TotalNetProfitCNY)
	}
	h := resp.Holdings[0]
	if h.GrossMarginPct != nil || h.GrossProfit != nil || h.FreeCashFlow != nil {
		t.Fatalf("expected nil grossMargin/grossProfit/fcf for bank, got %+v", h)
	}
}

func TestCalculateDemoFourHoldingsWithFX(t *testing.T) {
	hkMock := model.Company{
		ID: "hk_mock", Code: "00700.HK", Name: "港股测试", Sector: consts.SectorTech, SectorName: "科技",
		TotalShares: 9120235999, ReportCurrency: "CNY",
		TTMRevenue: "802016000000.00", TTMNetProfit: "236469000000.00",
		TTMOwnerEarnings: "37028000000.00", DividendCurrency: "HKD",
		TTMDividend: "48337250794.70",
	}
	companies := append(model.DefaultCompanies(), hkMock)
	holdings := map[string]uint64{
		"moutai":    900,
		"wuliangye": 4800,
		"cmb":       15000,
		"midea":     3000,
		"hk_mock":   1500,
	}
	resp, err := Calculate(holdings, companies, model.DefaultFXRates(), "2026-12-18", 5)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if resp.CompanyCount != 5 || len(resp.Holdings) != 5 {
		t.Fatalf("expected 5 holdings, got %d", resp.CompanyCount)
	}
	if resp.Summary.GrossMarginPct == nil || resp.Summary.NetMarginPct == nil || resp.Summary.PayoutRatioPct == nil {
		t.Fatalf("expected non-nil ratios, got %+v", resp.Summary)
	}

	var hkItem *HoldingItem
	for i := range resp.Holdings {
		if resp.Holdings[i].CompanyID == "hk_mock" {
			hkItem = &resp.Holdings[i]
			break
		}
	}
	if hkItem == nil {
		t.Fatal("hk_mock missing from holdings")
	}
	if hkItem.ReportCurrency != "CNY" || hkItem.DividendCurrency != "HKD" {
		t.Fatalf("expected CNY report & HKD dividend, got report=%s div=%s", hkItem.ReportCurrency, hkItem.DividendCurrency)
	}
	if hkItem.Dividend == hkItem.DividendCNY {
		t.Fatalf("expected CNY dividend to differ from HKD dividend, both=%s", hkItem.Dividend)
	}
}

func TestCalculateMissingFXRateReturnsError(t *testing.T) {
	hkMock := model.Company{
		ID: "hk_mock", Code: "00700.HK", Name: "港股测试", Sector: consts.SectorTech,
		TotalShares: 1000000, ReportCurrency: "CNY",
		TTMRevenue: "1000000.00", TTMNetProfit: "100000.00",
		TTMOwnerEarnings: "100000.00", DividendCurrency: "HKD", TTMDividend: "50000.00",
	}
	_, err := Calculate(
		map[string]uint64{"hk_mock": 1500},
		[]model.Company{hkMock},
		nil,
		"2026-12-18",
		1,
	)
	if err == nil {
		t.Fatal("expected error when HKD fx rate is missing")
	}
}

func TestCalculateNonPositiveFXRateReturnsError(t *testing.T) {
	for _, badRate := range []string{"0", "-0.85"} {
		_, err := Calculate(
			map[string]uint64{"moutai": 100},
			model.DefaultCompanies(),
			[]model.FXRate{{Currency: "hkd", RateToCNY: badRate}},
			"2026-12-18",
			1,
		)
		if err == nil {
			t.Fatalf("expected error for non-positive fx rate %q", badRate)
		}
	}
}
