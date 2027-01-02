package model

import (
	"encoding/json"
	"strings"
	"sync"

	factorydata "cashcow-backend/data"
)

// RevenueMixItem 表示主营构成单条拆解（pct 之和为 100.0）
type RevenueMixItem struct {
	Name string  `json:"name"`
	Pct  float64 `json:"pct"`
}

// AnnualFinancialRow 表示单年核心财报行（单位：亿元）
type AnnualFinancialRow struct {
	Year        int      `json:"year"`
	RevenueYi   float64  `json:"revenueYi"`
	NetProfitYi float64  `json:"netProfitYi"`
	FCFYi       *float64 `json:"fcfYi"`
	ReturnYi    float64  `json:"returnYi"`
}

// CompanyOnePageRecord 对应前端 FactorySheet 的 OnePage 客观财报底表
type CompanyOnePageRecord struct {
	CompanyID          string               `json:"companyId"`
	AllTimeReturnYi    float64              `json:"allTimeReturnYi"`
	AllTimeBuybackYi   float64              `json:"allTimeBuybackYi"`
	AllTimeFinancingYi float64              `json:"allTimeFinancingYi"`
	ReturnToFinancing  float64              `json:"returnToFinancing"`
	MixYear            int                  `json:"mixYear"`
	RevenueMix         []RevenueMixItem     `json:"revenueMix"`
	IsFinancial        bool                 `json:"isFinancial"`
	FiveYear           []AnnualFinancialRow `json:"fiveYear"`
}

// AnnualShareholderReturn 表示单年每股分红与注销式回购（元/股）
type AnnualShareholderReturn struct {
	Year                  int     `json:"year"`
	DividendPerShare      float64 `json:"dividendPerShare"`
	CancelBuybackPerShare float64 `json:"cancelBuybackPerShare"`
	TotalBuybackPerShare  float64 `json:"totalBuybackPerShare"`
}

// FiveYearReturnProfile 对应前端 FactorySheet 的 2021-2025 每股股东回报微柱数据
type FiveYearReturnProfile struct {
	CompanyID             string                    `json:"companyId"`
	FiveYearDividend      float64                   `json:"fiveYearDividend"`
	FiveYearBuyback       float64                   `json:"fiveYearBuyback"`
	FiveYearCancelBuyback float64                   `json:"fiveYearCancelBuyback"`
	FiveYearTotal         float64                   `json:"fiveYearTotal"`
	Years                 []AnnualShareholderReturn `json:"years"`
}

// CompanyProfileResponse 是 GET /api/v1/companies/profile?id=<companyId> 的返回结构
type CompanyProfileResponse struct {
	CompanyID      string                 `json:"companyId"`
	OnePage        *CompanyOnePageRecord  `json:"onePage"`
	FiveYearReturn *FiveYearReturnProfile `json:"fiveYearReturn"`
}

type factorySheetDataset struct {
	Companies      []Company                        `json:"companies"`
	OnePage        map[string]CompanyOnePageRecord  `json:"onePage"`
	FiveYearReturn map[string]FiveYearReturnProfile `json:"fiveYearReturn"`
}

var (
	factorySheetOnce sync.Once
	factorySheetData factorySheetDataset
	codeToCompanyID  map[string]string
)

func loadFactorySheetDataset() *factorySheetDataset {
	factorySheetOnce.Do(func() {
		if len(factorydata.FactorySheet4PlusJSON) == 0 {
			return
		}
		var parsed factorySheetDataset
		if err := json.Unmarshal(factorydata.FactorySheet4PlusJSON, &parsed); err != nil {
			return
		}
		codeToCompanyID = make(map[string]string, len(parsed.Companies)+21)
		for _, c := range DefaultCompanies() {
			codeToCompanyID[strings.ToUpper(c.Code)] = c.ID
		}
		for i := range parsed.Companies {
			if parsed.Companies[i].SectorName == "" {
				parsed.Companies[i].SectorName = parsed.Companies[i].Sector.Name()
			}
			if parsed.Companies[i].SubSectorName == "" {
				parsed.Companies[i].SubSectorName = parsed.Companies[i].SubSector.Name()
			}
			if len(parsed.Companies[i].PhysicalJSON) == 0 {
				parsed.Companies[i].PhysicalJSON = json.RawMessage(`{}`)
			}
			codeToCompanyID[strings.ToUpper(parsed.Companies[i].Code)] = parsed.Companies[i].ID
		}
		factorySheetData = parsed
	})
	return &factorySheetData
}

// ExtendedCompanies 返回除 21 家核心公司之外的 4.0+ 现金牛扩展名录（只读副本）。
func ExtendedCompanies() []Company {
	ds := loadFactorySheetDataset()
	if len(ds.Companies) == 0 {
		return nil
	}
	out := make([]Company, len(ds.Companies))
	copy(out, ds.Companies)
	return out
}

// MergeExtendedCompanies 将基础名录（如 21 家核心公司）与 4.0+ 扩展名录按 ID/Code 去重合并，
// 始终保持基础名录顺序与字段原样不被覆盖。
func MergeExtendedCompanies(base []Company) []Company {
	ext := loadFactorySheetDataset().Companies
	if len(ext) == 0 {
		return base
	}
	seenID := make(map[string]struct{}, len(base)+len(ext))
	seenCode := make(map[string]struct{}, len(base)+len(ext))
	out := make([]Company, 0, len(base)+len(ext))
	for _, c := range base {
		seenID[c.ID] = struct{}{}
		if c.Code != "" {
			seenCode[strings.ToUpper(c.Code)] = struct{}{}
		}
		out = append(out, c)
	}
	for _, c := range ext {
		if _, ok := seenID[c.ID]; ok {
			continue
		}
		if c.Code != "" {
			if _, ok := seenCode[strings.ToUpper(c.Code)]; ok {
				continue
			}
		}
		seenID[c.ID] = struct{}{}
		if c.Code != "" {
			seenCode[strings.ToUpper(c.Code)] = struct{}{}
		}
		out = append(out, c)
	}
	return out
}

// LookupCompanyProfile 按 companyId（或标准股票代码如 600809.SH）查询单公司实业档案。
func LookupCompanyProfile(id string) (*CompanyProfileResponse, bool) {
	key := strings.TrimSpace(id)
	if key == "" {
		return nil, false
	}
	ds := loadFactorySheetDataset()

	resolvedID := key
	_, hasOnePage := ds.OnePage[resolvedID]
	_, hasFiveYear := ds.FiveYearReturn[resolvedID]
	if !hasOnePage && !hasFiveYear {
		lowerKey := strings.ToLower(key)
		if lowerKey != resolvedID {
			_, hasOnePage = ds.OnePage[lowerKey]
			_, hasFiveYear = ds.FiveYearReturn[lowerKey]
			if hasOnePage || hasFiveYear {
				resolvedID = lowerKey
			}
		}
	}
	if !hasOnePage && !hasFiveYear {
		if mapped, ok := codeToCompanyID[strings.ToUpper(key)]; ok {
			resolvedID = mapped
			_, hasOnePage = ds.OnePage[resolvedID]
			_, hasFiveYear = ds.FiveYearReturn[resolvedID]
		}
	}
	if !hasOnePage && !hasFiveYear {
		return nil, false
	}

	resp := &CompanyProfileResponse{CompanyID: resolvedID}
	if hasOnePage {
		rec := ds.OnePage[resolvedID]
		resp.OnePage = &rec
	}
	if hasFiveYear {
		rec := ds.FiveYearReturn[resolvedID]
		resp.FiveYearReturn = &rec
	}
	return resp, true
}
