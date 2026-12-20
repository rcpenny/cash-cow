package jobs

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"math/big"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"

	"cashcow-backend/internal/domain/consts"
	"cashcow-backend/internal/model"
	"cashcow-backend/internal/store"
)

const (
	DefaultEastmoneyAShareBase = "https://datacenter-web.eastmoney.com/api/data/v1/get"
	DefaultEastmoneyHKBase     = "https://datacenter.eastmoney.com/securities/api/data/v1/get"
)

// SyncCompanyTTMJob 从东方财富公开 F10 数据中心接口刷新严选公司的总股本与滚动 TTM 财报指标。
type SyncCompanyTTMJob struct {
	Store      store.Store
	HTTPClient *http.Client
	AShareBase string
	HKBase     string
	Now        func() time.Time
}

func NewSyncCompanyTTMJob(st store.Store) *SyncCompanyTTMJob {
	return &SyncCompanyTTMJob{
		Store:      st,
		HTTPClient: &http.Client{Timeout: 15 * time.Second},
		AShareBase: DefaultEastmoneyAShareBase,
		HKBase:     DefaultEastmoneyHKBase,
		Now:        time.Now,
	}
}

func (j *SyncCompanyTTMJob) Name() string {
	return "sync_company_ttm"
}

func (j *SyncCompanyTTMJob) Run(ctx context.Context) error {
	companies, err := j.Store.GetCompanies()
	if err != nil {
		return fmt.Errorf("load companies: %w", err)
	}
	if len(companies) == 0 {
		return fmt.Errorf("no companies configured")
	}

	updated := make([]model.Company, len(companies))
	copy(updated, companies)

	successCount := 0
	var lastErr error
	for i := range updated {
		c := updated[i]
		var syncErr error
		if strings.HasSuffix(strings.ToUpper(c.Code), ".HK") {
			syncErr = j.syncHKCompany(ctx, &updated[i])
		} else {
			syncErr = j.syncAShareCompany(ctx, &updated[i])
		}
		if syncErr != nil {
			lastErr = syncErr
			log.Printf("⚠️  sync_company_ttm skip %s (%s): %v", c.ID, c.Code, syncErr)
			continue
		}
		successCount++
	}

	if successCount == 0 {
		return fmt.Errorf("all %d companies failed to sync (last error: %v)", len(companies), lastErr)
	}
	if err := j.Store.SaveCompanies(updated); err != nil {
		return fmt.Errorf("save companies: %w", err)
	}
	return nil
}

type eastmoneyEnvelope struct {
	Success bool `json:"success"`
	Result  *struct {
		Data []map[string]any `json:"data"`
	} `json:"result"`
}

func (j *SyncCompanyTTMJob) fetchRows(ctx context.Context, baseURL string, params url.Values) ([]map[string]any, error) {
	client := j.HTTPClient
	if client == nil {
		client = &http.Client{Timeout: 15 * time.Second}
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, baseURL+"?"+params.Encode(), nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("User-Agent", "Mozilla/5.0 (compatible; CashCowBot/1.0)")
	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("HTTP %d", resp.StatusCode)
	}

	dec := json.NewDecoder(resp.Body)
	dec.UseNumber()
	var env eastmoneyEnvelope
	if err := dec.Decode(&env); err != nil {
		return nil, err
	}
	if env.Result == nil {
		return nil, nil
	}
	return env.Result.Data, nil
}

func (j *SyncCompanyTTMJob) syncAShareCompany(ctx context.Context, c *model.Company) error {
	base := j.AShareBase
	if base == "" {
		base = DefaultEastmoneyAShareBase
	}
	filter := fmt.Sprintf(`(SECUCODE="%s")`, c.Code)

	// 1. 利润表（营收、成本、归母净利润）
	incRows, err := j.fetchRows(ctx, base, url.Values{
		"reportName":  {"RPT_DMSK_FN_INCOME"},
		"columns":     {"SECUCODE,REPORT_DATE,TOTAL_OPERATE_INCOME,OPERATE_COST,PARENT_NETPROFIT"},
		"filter":      {filter},
		"pageSize":    {"8"},
		"sortColumns": {"REPORT_DATE"},
		"sortTypes":   {"-1"},
	})
	if err != nil {
		return fmt.Errorf("fetch A-share income: %w", err)
	}
	revMap, costMap, profitMap := map[string]*big.Rat{}, map[string]*big.Rat{}, map[string]*big.Rat{}
	latestDate := ""
	for _, row := range incRows {
		d := dateOnly(row["REPORT_DATE"])
		if d == "" {
			continue
		}
		if latestDate == "" {
			latestDate = d
		}
		if v, ok := ratFromAny(row["TOTAL_OPERATE_INCOME"]); ok {
			revMap[d] = v
		}
		if v, ok := ratFromAny(row["OPERATE_COST"]); ok {
			costMap[d] = v
		}
		if v, ok := ratFromAny(row["PARENT_NETPROFIT"]); ok {
			profitMap[d] = v
		}
	}
	if latestDate == "" {
		return fmt.Errorf("no income rows for %s", c.Code)
	}
	ttmRev, ok := rollTTM(revMap, latestDate)
	if !ok {
		return fmt.Errorf("cannot roll TTM revenue for %s at %s", c.Code, latestDate)
	}
	ttmProfit, ok := rollTTM(profitMap, latestDate)
	if !ok {
		return fmt.Errorf("cannot roll TTM net profit for %s at %s", c.Code, latestDate)
	}

	c.TTMRevenue = ttmRev.FloatString(2)
	c.TTMNetProfit = ttmProfit.FloatString(2)
	c.TTMUpdatedQuarter = dateToQuarter(latestDate)

	isFinance := c.Sector == consts.SectorFinance
	if isFinance {
		c.TTMGrossMargin = nil
		c.TTMFreeCashFlow = nil
		c.TTMOwnerEarnings = ttmProfit.FloatString(2)
	} else {
		if ttmCost, ok := rollTTM(costMap, latestDate); ok && ttmRev.Sign() > 0 {
			gm := new(big.Rat).Sub(ttmRev, ttmCost)
			gm.Quo(gm, ttmRev)
			s := gm.FloatString(4)
			c.TTMGrossMargin = &s
		}

		// 2. 现金流量表（经营现金流 - 资本开支 = FCF）
		cfRows, err := j.fetchRows(ctx, base, url.Values{
			"reportName":  {"RPT_DMSK_FN_CASHFLOW"},
			"columns":     {"SECUCODE,REPORT_DATE,NETCASH_OPERATE,CONSTRUCT_LONG_ASSET"},
			"filter":      {filter},
			"pageSize":    {"8"},
			"sortColumns": {"REPORT_DATE"},
			"sortTypes":   {"-1"},
		})
		if err == nil && len(cfRows) > 0 {
			ocfMap, capexMap := map[string]*big.Rat{}, map[string]*big.Rat{}
			cfLatest := ""
			for _, row := range cfRows {
				d := dateOnly(row["REPORT_DATE"])
				if d == "" {
					continue
				}
				if cfLatest == "" {
					cfLatest = d
				}
				if v, ok := ratFromAny(row["NETCASH_OPERATE"]); ok {
					ocfMap[d] = v
				}
				if v, ok := ratFromAny(row["CONSTRUCT_LONG_ASSET"]); ok {
					capexMap[d] = v
				}
			}
			if ttmOCF, ok := rollTTM(ocfMap, cfLatest); ok {
				ttmCapex, hasCapex := rollTTM(capexMap, cfLatest)
				fcf := new(big.Rat).Set(ttmOCF)
				if hasCapex {
					fcf.Sub(fcf, ttmCapex)
				}
				s := fcf.FloatString(2)
				c.TTMFreeCashFlow = &s
				c.TTMOwnerEarnings = s
			}
		}
	}

	// 3. 分红明细与最新总股本
	divRows, err := j.fetchRows(ctx, base, url.Values{
		"reportName":  {"RPT_SHAREBONUS_DET"},
		"columns":     {"SECUCODE,REPORT_DATE,EX_DIVIDEND_DATE,PRETAX_BONUS_RMB,TOTAL_SHARES"},
		"filter":      {filter},
		"pageSize":    {"8"},
		"sortColumns": {"REPORT_DATE"},
		"sortTypes":   {"-1"},
	})
	if err == nil && len(divRows) > 0 {
		now := time.Now()
		if j.Now != nil {
			now = j.Now()
		}
		cutoff := now.AddDate(-1, 0, 0).Format("2006-01-02")
		totalDiv := new(big.Rat)
		ten := big.NewRat(10, 1)
		updatedShares := false
		for _, row := range divRows {
			sharesRat, hasShares := ratFromAny(row["TOTAL_SHARES"])
			if hasShares && !updatedShares && sharesRat.Sign() > 0 {
				if sh, err := parseUint64Rat(sharesRat); err == nil && sh > 0 {
					c.TotalShares = sh
					updatedShares = true
				}
			}
			exDate := dateOnly(row["EX_DIVIDEND_DATE"])
			bonusPer10, hasBonus := ratFromAny(row["PRETAX_BONUS_RMB"])
			if exDate != "" && exDate >= cutoff && hasBonus && bonusPer10.Sign() > 0 && hasShares {
				div := new(big.Rat).Quo(bonusPer10, ten)
				div.Mul(div, sharesRat)
				totalDiv.Add(totalDiv, div)
			}
		}
		if totalDiv.Sign() > 0 {
			c.TTMDividend = totalDiv.FloatString(2)
		}
	}
	return nil
}

func (j *SyncCompanyTTMJob) syncHKCompany(ctx context.Context, c *model.Company) error {
	base := j.HKBase
	if base == "" {
		base = DefaultEastmoneyHKBase
	}
	filter := fmt.Sprintf(`(SECUCODE="%s")`, c.Code)

	// 1. 港股主要财务指标（含营收、归母净利、毛利率、总股本、每股股息 HKD）
	rows, err := j.fetchRows(ctx, base, url.Values{
		"reportName":  {"RPT_HKF10_FN_MAININDICATOR"},
		"columns":     {"SECUCODE,REPORT_DATE,OPERATE_INCOME,HOLDER_PROFIT,GROSS_PROFIT_RATIO,ISSUED_COMMON_SHARES,DPS_HKD"},
		"filter":      {filter},
		"pageSize":    {"8"},
		"sortColumns": {"REPORT_DATE"},
		"sortTypes":   {"-1"},
	})
	if err != nil {
		return fmt.Errorf("fetch HK main indicator: %w", err)
	}
	revMap, profitMap := map[string]*big.Rat{}, map[string]*big.Rat{}
	latestDate := ""
	var latestGM *big.Rat
	var latestShares *big.Rat
	var latestDPS *big.Rat
	for _, row := range rows {
		d := dateOnly(row["REPORT_DATE"])
		if d == "" {
			continue
		}
		if latestDate == "" {
			latestDate = d
			if v, ok := ratFromAny(row["GROSS_PROFIT_RATIO"]); ok {
				latestGM = v
			}
			if v, ok := ratFromAny(row["ISSUED_COMMON_SHARES"]); ok {
				latestShares = v
			}
			if v, ok := ratFromAny(row["DPS_HKD"]); ok {
				latestDPS = v
			}
		}
		if v, ok := ratFromAny(row["OPERATE_INCOME"]); ok {
			revMap[d] = v
		}
		if v, ok := ratFromAny(row["HOLDER_PROFIT"]); ok {
			profitMap[d] = v
		}
	}
	if latestDate == "" {
		return fmt.Errorf("no HK indicator rows for %s", c.Code)
	}
	ttmRev, ok := rollTTM(revMap, latestDate)
	if !ok {
		return fmt.Errorf("cannot roll HK TTM revenue for %s", c.Code)
	}
	ttmProfit, ok := rollTTM(profitMap, latestDate)
	if !ok {
		return fmt.Errorf("cannot roll HK TTM profit for %s", c.Code)
	}

	c.TTMRevenue = ttmRev.FloatString(2)
	c.TTMNetProfit = ttmProfit.FloatString(2)
	c.TTMUpdatedQuarter = dateToQuarter(latestDate)

	if latestShares != nil && latestShares.Sign() > 0 {
		if sh, err := parseUint64Rat(latestShares); err == nil && sh > 0 {
			c.TotalShares = sh
		}
		if latestDPS != nil && latestDPS.Sign() > 0 {
			div := new(big.Rat).Mul(latestDPS, latestShares)
			c.TTMDividend = div.FloatString(2)
		}
	}

	if c.Sector == consts.SectorFinance {
		c.TTMGrossMargin = nil
		c.TTMFreeCashFlow = nil
		c.TTMOwnerEarnings = ttmProfit.FloatString(2)
		return nil
	}

	if latestGM != nil {
		gm := new(big.Rat).Quo(latestGM, big.NewRat(100, 1))
		s := gm.FloatString(4)
		c.TTMGrossMargin = &s
	}

	// 2. 港股现金流量表（经营业务现金净额 - 购建固定资产）
	cfRows, err := j.fetchRows(ctx, base, url.Values{
		"reportName":  {"RPT_HKF10_FN_CASHFLOW_PC"},
		"columns":     {"SECUCODE,REPORT_DATE,STD_ITEM_NAME,AMOUNT"},
		"filter":      {filter},
		"pageSize":    {"120"},
		"sortColumns": {"REPORT_DATE"},
		"sortTypes":   {"-1"},
	})
	if err == nil && len(cfRows) > 0 {
		ocfMap, capexMap := map[string]*big.Rat{}, map[string]*big.Rat{}
		cfLatest := ""
		for _, row := range cfRows {
			d := dateOnly(row["REPORT_DATE"])
			item, _ := row["STD_ITEM_NAME"].(string)
			val, ok := ratFromAny(row["AMOUNT"])
			if d == "" || !ok {
				continue
			}
			if cfLatest == "" {
				cfLatest = d
			}
			switch item {
			case "经营业务现金净额":
				ocfMap[d] = val
			case "购建固定资产", "购置物业、厂房及设备":
				capexMap[d] = new(big.Rat).Abs(val)
			}
		}
		if ttmOCF, ok := rollTTM(ocfMap, cfLatest); ok {
			fcf := new(big.Rat).Set(ttmOCF)
			if ttmCapex, hasCapex := rollTTM(capexMap, cfLatest); hasCapex {
				fcf.Sub(fcf, ttmCapex)
			}
			s := fcf.FloatString(2)
			c.TTMFreeCashFlow = &s
			c.TTMOwnerEarnings = s
		}
	}
	return nil
}

// rollTTM 按「最新年报 + 本年最新季报 - 去年同期季报」计算滚动 12 个月数值；若最新即年报则直接返回。
func rollTTM(byDate map[string]*big.Rat, latestDate string) (*big.Rat, bool) {
	latest, ok := byDate[latestDate]
	if !ok || len(latestDate) < 10 {
		return nil, false
	}
	mmdd := latestDate[5:10]
	if mmdd == "12-31" {
		return new(big.Rat).Set(latest), true
	}
	year, err := strconv.Atoi(latestDate[:4])
	if err != nil {
		return nil, false
	}
	prevAnnual, okA := byDate[fmt.Sprintf("%04d-12-31", year-1)]
	prevSame, okS := byDate[fmt.Sprintf("%04d-%s", year-1, mmdd)]
	if !okA || !okS {
		return nil, false
	}
	res := new(big.Rat).Add(latest, prevAnnual)
	res.Sub(res, prevSame)
	return res, true
}

func dateToQuarter(dateStr string) string {
	if len(dateStr) < 10 {
		return dateStr
	}
	y := dateStr[:4]
	switch dateStr[5:10] {
	case "03-31":
		return y + "Q1"
	case "06-30":
		return y + "Q2"
	case "09-30":
		return y + "Q3"
	case "12-31":
		return y + "Q4"
	default:
		return dateStr
	}
}

func dateOnly(v any) string {
	s, ok := v.(string)
	if !ok || len(s) < 10 {
		return ""
	}
	return s[:10]
}

func ratFromAny(v any) (*big.Rat, bool) {
	switch x := v.(type) {
	case json.Number:
		return new(big.Rat).SetString(strings.TrimSpace(x.String()))
	case string:
		return new(big.Rat).SetString(strings.TrimSpace(x))
	case float64:
		return new(big.Rat).SetString(strconv.FormatFloat(x, 'f', -1, 64))
	default:
		return nil, false
	}
}

func parseUint64Rat(r *big.Rat) (uint64, error) {
	return strconv.ParseUint(r.FloatString(0), 10, 64)
}
