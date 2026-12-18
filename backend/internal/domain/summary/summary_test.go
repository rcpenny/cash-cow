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

func TestCalculateDemoFiveHoldingsWithFX(t *testing.T) {
	holdings := map[string]uint64{
		"moutai":    900,
		"wuliangye": 4800,
		"cmb":       15000,
		"midea":     3000,
		"tencent":   1500,
	}
	resp, err := Calculate(holdings, model.DefaultCompanies(), model.DefaultFXRates(), "2026-12-18", 5)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if resp.CompanyCount != 5 || len(resp.Holdings) != 5 {
		t.Fatalf("expected 5 holdings, got %d", resp.CompanyCount)
	}
	if resp.Summary.GrossMarginPct == nil || resp.Summary.NetMarginPct == nil || resp.Summary.PayoutRatioPct == nil {
		t.Fatalf("expected non-nil ratios, got %+v", resp.Summary)
	}

	// Verify Tencent dual-currency: CNY report + HKD dividend (rate = 0.8562)
	var tencent *HoldingItem
	for i := range resp.Holdings {
		if resp.Holdings[i].CompanyID == "tencent" {
			tencent = &resp.Holdings[i]
			break
		}
	}
	if tencent == nil {
		t.Fatal("tencent missing from holdings")
	}
	if tencent.ReportCurrency != "CNY" || tencent.DividendCurrency != "HKD" {
		t.Fatalf("expected CNY report & HKD dividend for tencent, got report=%s div=%s", tencent.ReportCurrency, tencent.DividendCurrency)
	}
	if tencent.Revenue != tencent.RevenueCNY {
		t.Fatalf("expected tencent CNY revenue to match report revenue, got %s vs %s", tencent.Revenue, tencent.RevenueCNY)
	}
	if tencent.Dividend == tencent.DividendCNY {
		t.Fatalf("expected tencent CNY dividend to differ from HKD dividend, both=%s", tencent.Dividend)
	}

	// Verify sector breakdown: 消费(2), 金融(1), 工业(1), 科技(1)
	if len(resp.SectorBreakdown) != 4 || resp.SectorBreakdown[0].Sector != consts.SectorConsumer || resp.SectorBreakdown[0].CompanyCount != 2 {
		t.Fatalf("unexpected sector breakdown: %+v", resp.SectorBreakdown)
	}
}

func TestCalculateMissingFXRateReturnsError(t *testing.T) {
	_, err := Calculate(
		map[string]uint64{"tencent": 1500},
		model.DefaultCompanies(),
		nil,
		"2026-12-18",
		1,
	)
	if err == nil {
		t.Fatal("expected error when HKD fx rate is missing")
	}
}
