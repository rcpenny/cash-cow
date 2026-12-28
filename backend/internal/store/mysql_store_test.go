package store

import (
	"io/fs"
	"os"
	"sort"
	"strings"
	"testing"

	sqlmigrations "cashcow-backend/sql"
)

func TestNormalizeMySQLDSN(t *testing.T) {
	got, err := NormalizeMySQLDSN("root:secret@tcp(127.0.0.1:3306)/cash_cow")
	if err != nil {
		t.Fatalf("NormalizeMySQLDSN returned error: %v", err)
	}
	for _, want := range []string{"parseTime=true", "multiStatements=true", "charset=utf8mb4"} {
		if !strings.Contains(got, want) {
			t.Errorf("normalized DSN %q missing %q", got, want)
		}
	}
}

func TestStripUseStatements(t *testing.T) {
	in := "-- comment\nUSE cash_cow;\nCREATE TABLE foo (id INT);\n"
	got := stripUseStatements(in)
	if strings.Contains(strings.ToUpper(got), "USE CASH_COW") {
		t.Fatalf("expected USE statement to be stripped, got: %q", got)
	}
	if !strings.Contains(got, "CREATE TABLE foo") {
		t.Fatalf("expected CREATE TABLE to remain, got: %q", got)
	}
}

func TestEmbeddedMigrationsPresent(t *testing.T) {
	entries, err := fs.ReadDir(sqlmigrations.Migrations, ".")
	if err != nil {
		t.Fatalf("ReadDir embedded migrations: %v", err)
	}
	names := make([]string, 0, len(entries))
	for _, e := range entries {
		names = append(names, e.Name())
	}
	sort.Strings(names)

	expected := []string{
		"001_companies.sql",
		"002_fx_rates.sql",
		"003_users.sql",
		"004_user_holdings.sql",
		"005_user_feedbacks.sql",
		"006_user_punches.sql",
		"007_company_events.sql",
		"008_user_holdings_sort_order.sql",
		"009_companies_roic_roe.sql",
	}
	if len(names) < len(expected) {
		t.Fatalf("expected at least %d migrations, got %v", len(expected), names)
	}
	for i, want := range expected {
		if names[i] != want {
			t.Errorf("migration[%d] = %q, want %q", i, names[i], want)
		}
		raw, err := fs.ReadFile(sqlmigrations.Migrations, want)
		if err != nil || len(strings.TrimSpace(string(raw))) == 0 {
			t.Errorf("migration %s failed to read or is empty", want)
		}
	}
}

func TestMySQLStoreIntegration(t *testing.T) {
	dsn := os.Getenv("TEST_MYSQL_DSN")
	if dsn == "" {
		t.Skip("set TEST_MYSQL_DSN to run MySQLStore integration test")
	}
	st, err := NewMySQLStore(dsn)
	if err != nil {
		t.Fatalf("NewMySQLStore failed: %v", err)
	}
	defer st.Close()

	comps, err := st.GetCompanies()
	if err != nil || len(comps) == 0 {
		t.Fatalf("GetCompanies failed: len=%d err=%v", len(comps), err)
	}
	userState, err := st.GetOrInit("test-openid-integration")
	if err != nil || userState.UserID == 0 {
		t.Fatalf("GetOrInit failed: state=%+v err=%v", userState, err)
	}
}
