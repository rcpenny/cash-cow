package model

import (
	"bytes"
	"crypto/sha256"
	"encoding/json"
	"image/png"
	"math"
	"strings"
	"testing"
	"unicode/utf8"

	factorydata "cashcow-backend/data"
)

func TestExtendedDatasetAndLogosParity(t *testing.T) {
	core := DefaultCompanies()
	ext := ExtendedCompanies()
	merged := MergeExtendedCompanies(core)

	if len(core) != 21 {
		t.Fatalf("expected 21 core companies, got %d", len(core))
	}
	if len(ext) != 428 {
		t.Fatalf("expected 428 extended companies, got %d", len(ext))
	}
	if len(merged) != 449 {
		t.Fatalf("expected 449 merged companies, got %d", len(merged))
	}

	seenID := make(map[string]bool, len(merged))
	seenCode := make(map[string]bool, len(merged))
	for _, c := range merged {
		if c.ID == "" || c.Code == "" || c.Name == "" || c.SectorName == "" || c.SubSectorName == "" || c.AdmissionNote == "" {
			t.Fatalf("company %+v has empty required metadata", c)
		}
		if seenID[c.ID] {
			t.Fatalf("duplicate company ID: %s", c.ID)
		}
		if seenCode[strings.ToUpper(c.Code)] {
			t.Fatalf("duplicate company code: %s", c.Code)
		}
		seenID[c.ID] = true
		seenCode[strings.ToUpper(c.Code)] = true

		// LookupCompanyProfile must resolve by exact ID, uppercase ID, and stock code
		for _, key := range []string{c.ID, strings.ToUpper(c.ID), c.Code} {
			prof, ok := LookupCompanyProfile(key)
			if !ok || prof == nil || prof.OnePage == nil || prof.FiveYearReturn == nil {
				t.Fatalf("LookupCompanyProfile(%q) failed for company %s", key, c.ID)
			}
			if prof.CompanyID != c.ID {
				t.Fatalf("LookupCompanyProfile(%q) resolved to %q, want %q", key, prof.CompanyID, c.ID)
			}
		}

		prof, _ := LookupCompanyProfile(c.ID)
		if len(prof.OnePage.FiveYear) != 5 || len(prof.FiveYearReturn.Years) != 5 {
			t.Fatalf("company %s expected 5-year series, got onePage=%d fiveYearReturn=%d",
				c.ID, len(prof.OnePage.FiveYear), len(prof.FiveYearReturn.Years))
		}
		for i, yr := range []int{2021, 2022, 2023, 2024, 2025} {
			if prof.OnePage.FiveYear[i].Year != yr || prof.FiveYearReturn.Years[i].Year != yr {
				t.Fatalf("company %s year mismatch at idx %d", c.ID, i)
			}
		}
		mixSum := 0.0
		for _, item := range prof.OnePage.RevenueMix {
			mixSum += item.Pct
		}
		if math.Abs(mixSum-100.0) > 0.2 {
			t.Fatalf("company %s revenueMix sum=%.2f out of tolerance", c.ID, mixSum)
		}
	}

	// All 428 extended companies must have valid physicalJson (verb + product)
	// and valid, 100% unique 128x128 transparent-corner PNGs in LogosFS
	badProducts := map[string]bool{
		"主业1": true, "其他": true, "公司权益": true, "非酒类": true, "医药商业": true,
	}
	seenLogoHashes := make(map[[32]byte]string, len(ext))
	for _, c := range ext {
		var pj struct {
			Verb    string `json:"verb"`
			Product string `json:"product"`
		}
		if err := json.Unmarshal(c.PhysicalJSON, &pj); err != nil {
			t.Fatalf("invalid physicalJson for %s: %v", c.ID, err)
		}
		if strings.TrimSpace(pj.Verb) == "" {
			t.Fatalf("company %s missing physicalJson.verb", c.ID)
		}
		prod := strings.TrimSpace(pj.Product)
		if prod != "" {
			n := utf8.RuneCountInString(prod)
			if badProducts[prod] || n < 2 || n > 4 {
				t.Fatalf("company %s invalid physicalJson.product %q (runes=%d)", c.ID, prod, n)
			}
		}

		raw, err := factorydata.LogosFS.ReadFile("logos/" + c.ID + ".png")
		if err != nil {
			t.Fatalf("missing embedded logo PNG for %s: %v", c.ID, err)
		}
		sum := sha256.Sum256(raw)
		if prev, dup := seenLogoHashes[sum]; dup {
			t.Fatalf("duplicate embedded logo PNG hash for %s (matches %s)", c.ID, prev)
		}
		seenLogoHashes[sum] = c.ID
		img, err := png.Decode(bytes.NewReader(raw))
		if err != nil {
			t.Fatalf("invalid PNG for %s: %v", c.ID, err)
		}
		b := img.Bounds()
		if b.Dx() != 128 || b.Dy() != 128 {
			t.Fatalf("logo %s expected 128x128, got %dx%d", c.ID, b.Dx(), b.Dy())
		}
		corners := [4][2]int{{0, 0}, {127, 0}, {0, 127}, {127, 127}}
		for _, pt := range corners {
			_, _, _, a := img.At(b.Min.X+pt[0], b.Min.Y+pt[1]).RGBA()
			if a != 0 {
				t.Fatalf("logo %s corner (%d,%d) is not transparent (alpha=%d)", c.ID, pt[0], pt[1], a)
			}
		}
	}
}
