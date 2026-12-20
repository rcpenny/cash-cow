package jobs

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"cashcow-backend/internal/domain/consts"
	"cashcow-backend/internal/model"
	"cashcow-backend/internal/store"
)

func TestSyncCompanyTTMJob(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		q := r.URL.Query()
		report := q.Get("reportName")
		filter := q.Get("filter")
		w.Header().Set("Content-Type", "application/json")

		switch {
		case report == "RPT_DMSK_FN_INCOME" && strings.Contains(filter, "600519.SH"):
			// TTM rev = 130 + 170 - 120 = 180; cost = 13 + 17 - 12 = 18 -> gm = 0.9000; profit = 65 + 85 - 60 = 90
			_, _ = w.Write([]byte(`{"success":true,"result":{"data":[
				{"SECUCODE":"600519.SH","REPORT_DATE":"2026-09-30 00:00:00","TOTAL_OPERATE_INCOME":130000,"OPERATE_COST":13000,"PARENT_NETPROFIT":65000},
				{"SECUCODE":"600519.SH","REPORT_DATE":"2025-12-31 00:00:00","TOTAL_OPERATE_INCOME":170000,"OPERATE_COST":17000,"PARENT_NETPROFIT":85000},
				{"SECUCODE":"600519.SH","REPORT_DATE":"2025-09-30 00:00:00","TOTAL_OPERATE_INCOME":120000,"OPERATE_COST":12000,"PARENT_NETPROFIT":60000}
			]}}`))
		case report == "RPT_DMSK_FN_CASHFLOW" && strings.Contains(filter, "600519.SH"):
			// TTM OCF = 80 + 100 - 70 = 110; CapEx = 2 + 5 - 1 = 6 -> FCF = 104
			_, _ = w.Write([]byte(`{"success":true,"result":{"data":[
				{"SECUCODE":"600519.SH","REPORT_DATE":"2026-09-30 00:00:00","NETCASH_OPERATE":80000,"CONSTRUCT_LONG_ASSET":2000},
				{"SECUCODE":"600519.SH","REPORT_DATE":"2025-12-31 00:00:00","NETCASH_OPERATE":100000,"CONSTRUCT_LONG_ASSET":5000},
				{"SECUCODE":"600519.SH","REPORT_DATE":"2025-09-30 00:00:00","NETCASH_OPERATE":70000,"CONSTRUCT_LONG_ASSET":1000}
			]}}`))
		case report == "RPT_SHAREBONUS_DET" && strings.Contains(filter, "600519.SH"):
			// Two dividends in last 365d: (250/10 + 280/10) * 1000 = 53000
			_, _ = w.Write([]byte(`{"success":true,"result":{"data":[
				{"SECUCODE":"600519.SH","REPORT_DATE":"2026-09-30 00:00:00","EX_DIVIDEND_DATE":"2026-12-18 00:00:00","PRETAX_BONUS_RMB":250,"TOTAL_SHARES":1000},
				{"SECUCODE":"600519.SH","REPORT_DATE":"2025-12-31 00:00:00","EX_DIVIDEND_DATE":"2026-06-26 00:00:00","PRETAX_BONUS_RMB":280,"TOTAL_SHARES":1000}
			]}}`))
		case report == "RPT_DMSK_FN_INCOME" && strings.Contains(filter, "600036.SH"):
			// Finance stock: annual latest -> rev=350000, profit=150000; GM & FCF must be nil, OwnerEarnings = profit
			_, _ = w.Write([]byte(`{"success":true,"result":{"data":[
				{"SECUCODE":"600036.SH","REPORT_DATE":"2025-12-31 00:00:00","TOTAL_OPERATE_INCOME":350000,"OPERATE_COST":null,"PARENT_NETPROFIT":150000}
			]}}`))
		case report == "RPT_SHAREBONUS_DET" && strings.Contains(filter, "600036.SH"):
			_, _ = w.Write([]byte(`{"success":true,"result":{"data":[
				{"SECUCODE":"600036.SH","REPORT_DATE":"2025-12-31 00:00:00","EX_DIVIDEND_DATE":"2026-07-01 00:00:00","PRETAX_BONUS_RMB":20,"TOTAL_SHARES":25000}
			]}}`))
		case report == "RPT_HKF10_FN_MAININDICATOR" && strings.Contains(filter, "00700.HK"):
			_, _ = w.Write([]byte(`{"success":true,"result":{"data":[
				{"SECUCODE":"00700.HK","REPORT_DATE":"2026-09-30 00:00:00","OPERATE_INCOME":600000,"HOLDER_PROFIT":180000,"GROSS_PROFIT_RATIO":56.79,"ISSUED_COMMON_SHARES":9000,"DPS_HKD":5.3},
				{"SECUCODE":"00700.HK","REPORT_DATE":"2025-12-31 00:00:00","OPERATE_INCOME":750000,"HOLDER_PROFIT":220000,"GROSS_PROFIT_RATIO":55.00,"ISSUED_COMMON_SHARES":9100,"DPS_HKD":4.5},
				{"SECUCODE":"00700.HK","REPORT_DATE":"2025-09-30 00:00:00","OPERATE_INCOME":550000,"HOLDER_PROFIT":160000,"GROSS_PROFIT_RATIO":54.00,"ISSUED_COMMON_SHARES":9100,"DPS_HKD":4.5}
			]}}`))
		case report == "RPT_HKF10_FN_CASHFLOW_PC" && strings.Contains(filter, "00700.HK"):
			_, _ = w.Write([]byte(`{"success":true,"result":{"data":[
				{"SECUCODE":"00700.HK","REPORT_DATE":"2026-09-30 00:00:00","STD_ITEM_NAME":"经营业务现金净额","AMOUNT":150000},
				{"SECUCODE":"00700.HK","REPORT_DATE":"2025-12-31 00:00:00","STD_ITEM_NAME":"经营业务现金净额","AMOUNT":200000},
				{"SECUCODE":"00700.HK","REPORT_DATE":"2025-09-30 00:00:00","STD_ITEM_NAME":"经营业务现金净额","AMOUNT":140000}
			]}}`))
		default:
			_, _ = w.Write([]byte(`{"success":true,"result":{"data":[]}}`))
		}
	}))
	defer srv.Close()

	st, err := store.NewLocalJSONStore(t.TempDir())
	if err != nil {
		t.Fatalf("init store: %v", err)
	}
	seed := []model.Company{
		{ID: "moutai", Code: "600519.SH", Name: "贵州茅台", Sector: consts.SectorConsumer},
		{ID: "cmb", Code: "600036.SH", Name: "招商银行", Sector: consts.SectorFinance},
		{ID: "tencent", Code: "00700.HK", Name: "腾讯控股", Sector: consts.SectorTech},
	}
	if err := st.SaveCompanies(seed); err != nil {
		t.Fatalf("save seed: %v", err)
	}

	job := &SyncCompanyTTMJob{
		Store:      st,
		HTTPClient: srv.Client(),
		AShareBase: srv.URL,
		HKBase:     srv.URL,
		Now:        func() time.Time { return time.Date(2026, 12, 21, 0, 0, 0, 0, time.UTC) },
	}
	if err := job.Run(context.Background()); err != nil {
		t.Fatalf("run sync_company_ttm: %v", err)
	}

	got, err := st.GetCompanies()
	if err != nil {
		t.Fatalf("get companies: %v", err)
	}
	// Moutai
	if got[0].TTMRevenue != "180000.00" || got[0].TTMNetProfit != "90000.00" || got[0].TTMOwnerEarnings != "104000.00" ||
		got[0].TTMGrossMargin == nil || *got[0].TTMGrossMargin != "0.9000" || got[0].TTMDividend != "53000.00" || got[0].TotalShares != 1000 || got[0].TTMUpdatedQuarter != "2026Q3" {
		t.Fatalf("unexpected moutai TTM: %+v", got[0])
	}
	// CMB (Finance)
	if got[1].TTMRevenue != "350000.00" || got[1].TTMGrossMargin != nil || got[1].TTMFreeCashFlow != nil ||
		got[1].TTMOwnerEarnings != "150000.00" || got[1].TTMDividend != "50000.00" || got[1].TotalShares != 25000 || got[1].TTMUpdatedQuarter != "2025Q4" {
		t.Fatalf("unexpected cmb TTM: %+v", got[1])
	}
	// Tencent (HK)
	if got[2].TTMRevenue != "800000.00" || got[2].TTMNetProfit != "240000.00" || got[2].TTMOwnerEarnings != "210000.00" ||
		got[2].TTMGrossMargin == nil || *got[2].TTMGrossMargin != "0.5679" || got[2].TTMDividend != "47700.00" || got[2].TotalShares != 9000 {
		t.Fatalf("unexpected tencent TTM: %+v", got[2])
	}
}
