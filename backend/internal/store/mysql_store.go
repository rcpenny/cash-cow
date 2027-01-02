package store

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"sort"
	"strings"
	"time"

	"github.com/go-sql-driver/mysql"

	"cashcow-backend/internal/domain/consts"
	"cashcow-backend/internal/model"
	sqlmigrations "cashcow-backend/sql"
)

// MySQLStore implements Store backed by MySQL 8.0 (e.g. WeChat Cloud Run Serverless MySQL).
type MySQLStore struct {
	db *sql.DB
}

// NormalizeMySQLDSN parses a MySQL DSN and ensures parseTime, charset, and multiStatements are set.
func NormalizeMySQLDSN(rawDSN string) (string, error) {
	cfg, err := mysql.ParseDSN(strings.TrimSpace(rawDSN))
	if err != nil {
		return "", fmt.Errorf("invalid MYSQL_DSN: %w", err)
	}
	cfg.ParseTime = true
	cfg.MultiStatements = true
	if cfg.Loc == nil {
		cfg.Loc = time.UTC
	}
	if cfg.Params == nil {
		cfg.Params = map[string]string{}
	}
	if _, ok := cfg.Params["charset"]; !ok {
		cfg.Params["charset"] = "utf8mb4"
	}
	return cfg.FormatDSN(), nil
}

func configurePool(db *sql.DB) {
	db.SetMaxOpenConns(16)
	db.SetMaxIdleConns(8)
	db.SetConnMaxLifetime(5 * time.Minute)
}

func nullStringFromPtr(p *string) sql.NullString {
	if p == nil {
		return sql.NullString{}
	}
	return sql.NullString{String: *p, Valid: true}
}

func nullStringFromTrimmedPtr(p *string, upper bool) sql.NullString {
	if p == nil {
		return sql.NullString{}
	}
	v := strings.TrimSpace(*p)
	if v == "" {
		return sql.NullString{}
	}
	if upper {
		v = strings.ToUpper(v)
	}
	return sql.NullString{String: v, Valid: true}
}

func ptrFromNullString(ns sql.NullString) *string {
	if !ns.Valid {
		return nil
	}
	v := ns.String
	return &v
}

// NewMySQLStore opens a MySQL 8.0 connection pool, runs embedded DDL migrations,
// and idempotently seeds default public catalog/fx/event records if empty.
func NewMySQLStore(rawDSN string) (*MySQLStore, error) {
	dsn, err := NormalizeMySQLDSN(rawDSN)
	if err != nil {
		return nil, err
	}

	db, err := sql.Open("mysql", dsn)
	if err != nil {
		return nil, fmt.Errorf("open mysql failed: %w", err)
	}
	configurePool(db)

	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	if err := db.PingContext(ctx); err != nil {
		// If the target database doesn't exist yet (MySQL Error 1049), attempt to create it automatically.
		var mErr *mysql.MySQLError
		if errors.As(err, &mErr) && mErr.Number == 1049 {
			_ = db.Close()
			if createErr := ensureDatabaseExists(ctx, dsn); createErr != nil {
				return nil, fmt.Errorf("auto-create mysql database failed: %w (original ping: %v)", createErr, err)
			}
			db, err = sql.Open("mysql", dsn)
			if err != nil {
				return nil, fmt.Errorf("re-open mysql failed: %w", err)
			}
			configurePool(db)
			if pingErr := db.PingContext(ctx); pingErr != nil {
				_ = db.Close()
				return nil, fmt.Errorf("ping mysql after create database failed: %w", pingErr)
			}
		} else {
			_ = db.Close()
			return nil, fmt.Errorf("ping mysql failed: %w", err)
		}
	}

	s := &MySQLStore{db: db}
	if err := s.runMigrations(ctx); err != nil {
		_ = db.Close()
		return nil, fmt.Errorf("run mysql migrations failed: %w", err)
	}
	if err := s.seedDefaultsIfEmpty(); err != nil {
		_ = db.Close()
		return nil, fmt.Errorf("seed default mysql data failed: %w", err)
	}
	return s, nil
}

// Close closes the underlying database pool.
func (s *MySQLStore) Close() error {
	if s.db == nil {
		return nil
	}
	return s.db.Close()
}

func isValidDBName(name string) bool {
	if name == "" || len(name) > 64 {
		return false
	}
	for _, r := range name {
		if !((r >= 'a' && r <= 'z') || (r >= 'A' && r <= 'Z') || (r >= '0' && r <= '9') || r == '_' || r == '-') {
			return false
		}
	}
	return true
}

func ensureDatabaseExists(ctx context.Context, normalizedDSN string) error {
	cfg, err := mysql.ParseDSN(normalizedDSN)
	if err != nil {
		return err
	}
	dbName := strings.TrimSpace(cfg.DBName)
	if !isValidDBName(dbName) {
		return fmt.Errorf("invalid database name %q", dbName)
	}
	cfg.DBName = ""
	adminDB, err := sql.Open("mysql", cfg.FormatDSN())
	if err != nil {
		return err
	}
	defer adminDB.Close()

	stmt := fmt.Sprintf("CREATE DATABASE IF NOT EXISTS `%s` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci", dbName)
	_, err = adminDB.ExecContext(ctx, stmt)
	return err
}

// stripUseStatements removes `USE xxx;` directives so DDL always targets the database configured in MYSQL_DSN.
func stripUseStatements(sqlText string) string {
	lines := strings.Split(sqlText, "\n")
	out := make([]string, 0, len(lines))
	for _, line := range lines {
		trimmed := strings.TrimSpace(line)
		upper := strings.ToUpper(trimmed)
		if strings.HasPrefix(upper, "USE ") && strings.HasSuffix(upper, ";") {
			continue
		}
		out = append(out, line)
	}
	return strings.TrimSpace(strings.Join(out, "\n"))
}

func (s *MySQLStore) runMigrations(ctx context.Context) error {
	const createMigrationsTable = `
CREATE TABLE IF NOT EXISTS schema_migrations (
  version    VARCHAR(64) NOT NULL,
  applied_at DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (version)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='自动迁移记录表';`

	if _, err := s.db.ExecContext(ctx, createMigrationsTable); err != nil {
		return err
	}

	entries, err := fs.ReadDir(sqlmigrations.Migrations, ".")
	if err != nil {
		return err
	}
	names := make([]string, 0, len(entries))
	for _, e := range entries {
		if !e.IsDir() && strings.HasSuffix(e.Name(), ".sql") {
			names = append(names, e.Name())
		}
	}
	sort.Strings(names)

	for _, name := range names {
		var exists int
		err := s.db.QueryRowContext(ctx, `SELECT 1 FROM schema_migrations WHERE version = ?`, name).Scan(&exists)
		if err == nil {
			continue
		}
		if !errors.Is(err, sql.ErrNoRows) {
			return err
		}

		raw, err := fs.ReadFile(sqlmigrations.Migrations, name)
		if err != nil {
			return err
		}
		stmt := stripUseStatements(string(raw))
		if stmt != "" {
			if _, err := s.db.ExecContext(ctx, stmt); err != nil {
				// Ignore duplicate column error (1060) in case an existing DB already has the column.
				var mErr *mysql.MySQLError
				if !(errors.As(err, &mErr) && mErr.Number == 1060) {
					return fmt.Errorf("migration %s failed: %w", name, err)
				}
			}
		}
		if _, err := s.db.ExecContext(ctx, `INSERT IGNORE INTO schema_migrations (version) VALUES (?)`, name); err != nil {
			return err
		}
	}
	return nil
}

func (s *MySQLStore) seedDefaultsIfEmpty() error {
	var fxCount int
	if err := s.db.QueryRow(`SELECT COUNT(*) FROM fx_rates`).Scan(&fxCount); err != nil {
		return err
	}
	if fxCount == 0 {
		if err := s.SaveFXRates(model.DefaultFXRates()); err != nil {
			return err
		}
	}

	var compCount int
	if err := s.db.QueryRow(`SELECT COUNT(*) FROM companies`).Scan(&compCount); err != nil {
		return err
	}
	if compCount == 0 {
		if err := s.SaveCompanies(model.DefaultCompanies()); err != nil {
			return err
		}
	}

	var eventCount int
	if err := s.db.QueryRow(`SELECT COUNT(*) FROM company_events`).Scan(&eventCount); err != nil {
		return err
	}
	if eventCount == 0 {
		if err := s.SaveCompanyEvents(model.DefaultCompanyEvents()); err != nil {
			return err
		}
	}
	return nil
}

func (s *MySQLStore) ensureUserID(openID string) (uint64, uint32, time.Time, time.Time, error) {
	var (
		userID    uint64
		capacity  uint32
		createdAt time.Time
		updatedAt time.Time
	)
	err := s.db.QueryRow(
		`SELECT user_id, punch_capacity, created_at, updated_at FROM users WHERE openid = ?`,
		openID,
	).Scan(&userID, &capacity, &createdAt, &updatedAt)
	if err == nil {
		return userID, capacity, createdAt, updatedAt, nil
	}
	if !errors.Is(err, sql.ErrNoRows) {
		return 0, 0, time.Time{}, time.Time{}, err
	}

	// New user: initialize with DefaultUserState (20 punch slots + default holdings for onboarding).
	st := model.DefaultUserState(openID, time.Now().UTC().Format(time.RFC3339))
	if err := s.Save(openID, st); err != nil {
		return 0, 0, time.Time{}, time.Time{}, err
	}
	err = s.db.QueryRow(
		`SELECT user_id, punch_capacity, created_at, updated_at FROM users WHERE openid = ?`,
		openID,
	).Scan(&userID, &capacity, &createdAt, &updatedAt)
	return userID, capacity, createdAt, updatedAt, err
}

func (s *MySQLStore) GetOrInit(openID string) (*model.UserState, error) {
	userID, capacity, createdAt, updatedAt, err := s.ensureUserID(openID)
	if err != nil {
		return nil, err
	}

	// Build company lookup for punch record code/name enrichment.
	compMap := make(map[string]model.Company)
	if comps, err := s.GetCompanies(); err == nil {
		for _, c := range comps {
			compMap[c.ID] = c
		}
	}

	holdings := make(map[string]uint64)
	order := make([]string, 0)
	hRows, err := s.db.Query(
		`SELECT company_id, shares FROM user_holdings WHERE user_id = ? ORDER BY sort_order ASC, company_id ASC`,
		userID,
	)
	if err != nil {
		return nil, err
	}
	defer hRows.Close()
	for hRows.Next() {
		var cid string
		var shares uint64
		if err := hRows.Scan(&cid, &shares); err != nil {
			return nil, err
		}
		holdings[cid] = shares
		if shares > 0 {
			order = append(order, cid)
		}
	}
	if err := hRows.Err(); err != nil {
		return nil, err
	}

	punches := make([]model.PunchRecord, 0)
	pRows, err := s.db.Query(
		`SELECT company_id, COALESCE(buy_reason, ''), punched_at FROM user_punches WHERE user_id = ? ORDER BY punched_at ASC, id ASC`,
		userID,
	)
	if err != nil {
		return nil, err
	}
	defer pRows.Close()
	for pRows.Next() {
		var cid, reason string
		var punchedAt time.Time
		if err := pRows.Scan(&cid, &reason, &punchedAt); err != nil {
			return nil, err
		}
		rec := model.PunchRecord{
			CompanyID: cid,
			Date:      punchedAt.Format("2006-01-02"),
			PunchedAt: punchedAt.UTC().Format(time.RFC3339),
			Reason:    reason,
			Active:    holdings[cid] > 0,
		}
		if c, ok := compMap[cid]; ok {
			rec.Code = c.Code
			rec.Name = c.Name
		}
		punches = append(punches, rec)
	}
	if err := pRows.Err(); err != nil {
		return nil, err
	}

	st := &model.UserState{
		UserID:        userID,
		OpenID:        openID,
		PunchCapacity: capacity,
		Order:         order,
		Holdings:      holdings,
		PunchHistory:  punches,
		CreatedAt:     createdAt.UTC().Format(time.RFC3339),
		UpdatedAt:     updatedAt.UTC().Format(time.RFC3339),
	}
	normalizeUserState(openID, st)
	return st, nil
}

func (s *MySQLStore) Save(openID string, state *model.UserState) error {
	normalizeUserState(openID, state)

	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback() }()

	var userID uint64
	err = tx.QueryRow(`SELECT user_id FROM users WHERE openid = ? FOR UPDATE`, openID).Scan(&userID)
	if errors.Is(err, sql.ErrNoRows) {
		res, iErr := tx.Exec(
			`INSERT INTO users (openid, punch_capacity) VALUES (?, ?)
			 ON DUPLICATE KEY UPDATE user_id = LAST_INSERT_ID(user_id), punch_capacity = VALUES(punch_capacity)`,
			openID, state.PunchCapacity,
		)
		if iErr != nil {
			return iErr
		}
		lastID, lErr := res.LastInsertId()
		if lErr != nil {
			return lErr
		}
		userID = uint64(lastID)
	} else if err != nil {
		return err
	} else {
		if _, err := tx.Exec(
			`UPDATE users SET punch_capacity = ? WHERE user_id = ?`,
			state.PunchCapacity, userID,
		); err != nil {
			return err
		}
	}
	state.UserID = userID

	// Upsert punch records (append-only semantics, update buy_reason if provided).
	for _, rec := range state.PunchHistory {
		punchedAt := parseDateTimeOrNow(rec.PunchedAt, rec.Date)
		var reason sql.NullString
		if strings.TrimSpace(rec.Reason) != "" {
			reason = sql.NullString{String: rec.Reason, Valid: true}
		}
		if _, err = tx.Exec(
			`INSERT INTO user_punches (user_id, company_id, buy_reason, punched_at)
			 VALUES (?, ?, ?, ?)
			 ON DUPLICATE KEY UPDATE buy_reason = COALESCE(VALUES(buy_reason), buy_reason)`,
			userID, rec.CompanyID, reason, punchedAt,
		); err != nil {
			return err
		}
	}

	// Build sort_order map from state.Order.
	orderPos := make(map[string]int, len(state.Order))
	for i, cid := range state.Order {
		orderPos[cid] = i + 1
	}

	for cid, shares := range state.Holdings {
		pos := orderPos[cid]
		if pos == 0 {
			pos = len(state.Order) + 100
		}
		if _, err = tx.Exec(
			`INSERT INTO user_holdings (user_id, company_id, shares, sort_order)
			 VALUES (?, ?, ?, ?)
			 ON DUPLICATE KEY UPDATE shares = VALUES(shares), sort_order = VALUES(sort_order)`,
			userID, cid, shares, pos,
		); err != nil {
			return err
		}
	}

	if err = tx.Commit(); err != nil {
		return err
	}
	state.UpdatedAt = time.Now().UTC().Format(time.RFC3339)
	return nil
}

func (s *MySQLStore) CreateFeedback(openID string, fb *model.UserFeedback) (*model.UserFeedback, error) {
	userID, _, _, _, err := s.ensureUserID(openID)
	if err != nil {
		return nil, err
	}

	now := time.Now().UTC()
	dateStr := fb.FeedbackDate
	if dateStr == "" {
		dateStr = now.Format("2006-01-02")
	}
	status := fb.Status
	if status == "" {
		status = model.FeedbackStatusPending
	}

	res, err := s.db.Exec(
		`INSERT INTO user_feedbacks (user_id, feedback_date, category, content, status)
		 VALUES (?, ?, ?, ?, ?)`,
		userID, dateStr, fb.Category, fb.Content, status,
	)
	if err != nil {
		var mErr *mysql.MySQLError
		if errors.As(err, &mErr) && mErr.Number == 1062 {
			return nil, ErrDailyFeedbackLimit
		}
		return nil, err
	}
	id, _ := res.LastInsertId()
	return &model.UserFeedback{
		ID:           uint64(id),
		UserID:       userID,
		OpenID:       openID,
		FeedbackDate: dateStr,
		Category:     fb.Category,
		Content:      fb.Content,
		Status:       status,
		CreatedAt:    now.Format(time.RFC3339),
	}, nil
}

func (s *MySQLStore) ListUserFeedbacks(openID string) ([]model.UserFeedback, error) {
	rows, err := s.db.Query(
		`SELECT f.id, f.user_id, COALESCE(u.openid, ''), DATE_FORMAT(f.feedback_date, '%Y-%m-%d'),
		        f.category, f.content, f.status,
		        COALESCE(f.reply_content, ''), f.replied_at, f.reply_read_at, f.created_at
		   FROM user_feedbacks f
		   JOIN users u ON u.user_id = f.user_id
		  WHERE u.openid = ?
		  ORDER BY f.id DESC`,
		openID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanFeedbackRows(rows)
}

func (s *MySQLStore) MarkFeedbackRepliesRead(openID string) (int, error) {
	res, err := s.db.Exec(
		`UPDATE user_feedbacks f
		   JOIN users u ON u.user_id = f.user_id
		    SET f.reply_read_at = UTC_TIMESTAMP()
		  WHERE u.openid = ?
		    AND f.reply_content IS NOT NULL
		    AND f.reply_content <> ''
		    AND f.reply_read_at IS NULL`,
		openID,
	)
	if err != nil {
		return 0, err
	}
	n, _ := res.RowsAffected()
	return int(n), nil
}

func (s *MySQLStore) ListAllFeedbacks(statusFilter string) ([]model.UserFeedback, error) {
	where := ""
	switch statusFilter {
	case "pending":
		where = "WHERE (f.reply_content IS NULL OR f.reply_content = '')"
	case "replied":
		where = "WHERE (f.reply_content IS NOT NULL AND f.reply_content <> '')"
	}
	query := fmt.Sprintf(
		`SELECT f.id, f.user_id, COALESCE(u.openid, ''), DATE_FORMAT(f.feedback_date, '%%Y-%%m-%%d'),
		        f.category, f.content, f.status,
		        COALESCE(f.reply_content, ''), f.replied_at, f.reply_read_at, f.created_at
		   FROM user_feedbacks f
		   LEFT JOIN users u ON u.user_id = f.user_id
		   %s
		  ORDER BY f.id DESC`,
		where,
	)
	rows, err := s.db.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanFeedbackRows(rows)
}

func (s *MySQLStore) ReplyFeedback(id uint64, replyContent, status string) (*model.UserFeedback, error) {
	var res sql.Result
	var err error
	if status != "" {
		res, err = s.db.Exec(
			`UPDATE user_feedbacks
			    SET reply_content = ?, replied_at = UTC_TIMESTAMP(), reply_read_at = NULL, status = ?
			  WHERE id = ?`,
			replyContent, status, id,
		)
	} else {
		res, err = s.db.Exec(
			`UPDATE user_feedbacks
			    SET reply_content = ?, replied_at = UTC_TIMESTAMP(), reply_read_at = NULL
			  WHERE id = ?`,
			replyContent, id,
		)
	}
	if err != nil {
		return nil, err
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		// Verify existence in case replyContent & status were identical.
		var exists int
		if qErr := s.db.QueryRow(`SELECT 1 FROM user_feedbacks WHERE id = ?`, id).Scan(&exists); qErr != nil {
			if errors.Is(qErr, sql.ErrNoRows) {
				return nil, ErrFeedbackNotFound
			}
			return nil, qErr
		}
	}

	rows, err := s.db.Query(
		`SELECT f.id, f.user_id, COALESCE(u.openid, ''), DATE_FORMAT(f.feedback_date, '%Y-%m-%d'),
		        f.category, f.content, f.status,
		        COALESCE(f.reply_content, ''), f.replied_at, f.reply_read_at, f.created_at
		   FROM user_feedbacks f
		   LEFT JOIN users u ON u.user_id = f.user_id
		  WHERE f.id = ?`,
		id,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	list, err := scanFeedbackRows(rows)
	if err != nil {
		return nil, err
	}
	if len(list) == 0 {
		return nil, ErrFeedbackNotFound
	}
	return &list[0], nil
}

func scanFeedbackRows(rows *sql.Rows) ([]model.UserFeedback, error) {
	out := make([]model.UserFeedback, 0)
	for rows.Next() {
		var (
			fb          model.UserFeedback
			repliedAt   sql.NullTime
			replyReadAt sql.NullTime
			createdAt   time.Time
		)
		if err := rows.Scan(
			&fb.ID,
			&fb.UserID,
			&fb.OpenID,
			&fb.FeedbackDate,
			&fb.Category,
			&fb.Content,
			&fb.Status,
			&fb.ReplyContent,
			&repliedAt,
			&replyReadAt,
			&createdAt,
		); err != nil {
			return nil, err
		}
		if repliedAt.Valid {
			fb.RepliedAt = repliedAt.Time.UTC().Format(time.RFC3339)
		}
		if replyReadAt.Valid {
			fb.ReplyReadAt = replyReadAt.Time.UTC().Format(time.RFC3339)
		}
		fb.CreatedAt = createdAt.UTC().Format(time.RFC3339)
		out = append(out, fb)
	}
	return out, rows.Err()
}

func (s *MySQLStore) GetFXRates() ([]model.FXRate, error) {
	rows, err := s.db.Query(`SELECT currency, rate_to_cny, updated_at FROM fx_rates ORDER BY currency ASC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]model.FXRate, 0)
	for rows.Next() {
		var (
			r         model.FXRate
			updatedAt time.Time
		)
		if err := rows.Scan(&r.Currency, &r.RateToCNY, &updatedAt); err != nil {
			return nil, err
		}
		r.UpdatedAt = updatedAt.UTC().Format(time.RFC3339)
		out = append(out, r)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	if len(out) == 0 {
		return model.DefaultFXRates(), nil
	}
	return out, nil
}

func (s *MySQLStore) SaveFXRates(rates []model.FXRate) error {
	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback() }()

	for _, r := range rates {
		if strings.EqualFold(r.Currency, "CNY") {
			continue
		}
		if _, err := tx.Exec(
			`INSERT INTO fx_rates (currency, rate_to_cny)
			 VALUES (?, ?)
			 ON DUPLICATE KEY UPDATE rate_to_cny = VALUES(rate_to_cny)`,
			strings.ToUpper(r.Currency), r.RateToCNY,
		); err != nil {
			return err
		}
	}
	return tx.Commit()
}

func (s *MySQLStore) GetCompanies() ([]model.Company, error) {
	rows, err := s.db.Query(
		`SELECT id, code, name, alias, sector, sub_sector, total_shares,
		        report_currency, ttm_revenue, ttm_gross_margin, ttm_roic, ttm_roe, ttm_net_profit,
		        ttm_free_cash_flow, ttm_owner_earnings, dividend_currency,
		        ttm_dividend, ttm_updated_quarter, employee_cnt, physical_json,
		        admission_note, is_cash_cow
		   FROM companies
		  ORDER BY id ASC`,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make([]model.Company, 0)
	for rows.Next() {
		var (
			c           model.Company
			sectorVal   uint8
			subSecVal   uint16
			grossMargin sql.NullString
			roic        sql.NullString
			roe         sql.NullString
			fcf         sql.NullString
			ownerEarn   sql.NullString
			empCnt      sql.NullInt64
			physRaw     []byte
			isCow       bool
		)
		if err := rows.Scan(
			&c.ID, &c.Code, &c.Name, &c.Alias, &sectorVal, &subSecVal, &c.TotalShares,
			&c.ReportCurrency, &c.TTMRevenue, &grossMargin, &roic, &roe, &c.TTMNetProfit,
			&fcf, &ownerEarn, &c.DividendCurrency,
			&c.TTMDividend, &c.TTMUpdatedQuarter, &empCnt, &physRaw,
			&c.AdmissionNote, &isCow,
		); err != nil {
			return nil, err
		}
		c.Sector = consts.Sector(sectorVal)
		c.SectorName = c.Sector.Name()
		c.SubSector = consts.SubSector(subSecVal)
		c.SubSectorName = c.SubSector.Name()
		c.TTMGrossMargin = ptrFromNullString(grossMargin)
		c.TTMROIC = ptrFromNullString(roic)
		c.TTMROE = ptrFromNullString(roe)
		c.TTMFreeCashFlow = ptrFromNullString(fcf)
		if ownerEarn.Valid {
			c.TTMOwnerEarnings = ownerEarn.String
		} else {
			c.TTMOwnerEarnings = c.TTMNetProfit
		}
		if empCnt.Valid {
			v := uint32(empCnt.Int64)
			c.EmployeeCnt = &v
		}
		if len(physRaw) > 0 {
			c.PhysicalJSON = json.RawMessage(append([]byte(nil), physRaw...))
		} else {
			c.PhysicalJSON = json.RawMessage(`{}`)
		}
		c.IsCashCow = isCow
		out = append(out, c)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	if len(out) == 0 {
		return model.MergeExtendedCompanies(model.DefaultCompanies()), nil
	}
	return model.MergeExtendedCompanies(out), nil
}

func (s *MySQLStore) SaveCompanies(companies []model.Company) error {
	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback() }()

	for _, c := range companies {
		grossMargin := nullStringFromPtr(c.TTMGrossMargin)
		roic := nullStringFromPtr(c.TTMROIC)
		roe := nullStringFromPtr(c.TTMROE)
		fcf := nullStringFromPtr(c.TTMFreeCashFlow)
		var empCnt sql.NullInt64
		if c.EmployeeCnt != nil {
			empCnt = sql.NullInt64{Int64: int64(*c.EmployeeCnt), Valid: true}
		}
		physBytes := []byte("{}")
		if len(c.PhysicalJSON) > 0 {
			physBytes = c.PhysicalJSON
		}
		// Note: ttm_owner_earnings is a STORED generated column and must not be written explicitly.
		if _, err = tx.Exec(
			`INSERT INTO companies (
			    id, code, name, alias, sector, sub_sector, total_shares,
			    report_currency, ttm_revenue, ttm_gross_margin, ttm_roic, ttm_roe, ttm_net_profit,
			    ttm_free_cash_flow, dividend_currency, ttm_dividend, ttm_updated_quarter,
			    employee_cnt, physical_json, admission_note, is_cash_cow
			 ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
			 ON DUPLICATE KEY UPDATE
			    code = VALUES(code),
			    name = VALUES(name),
			    alias = VALUES(alias),
			    sector = VALUES(sector),
			    sub_sector = VALUES(sub_sector),
			    total_shares = VALUES(total_shares),
			    report_currency = VALUES(report_currency),
			    ttm_revenue = VALUES(ttm_revenue),
			    ttm_gross_margin = VALUES(ttm_gross_margin),
			    ttm_roic = VALUES(ttm_roic),
			    ttm_roe = VALUES(ttm_roe),
			    ttm_net_profit = VALUES(ttm_net_profit),
			    ttm_free_cash_flow = VALUES(ttm_free_cash_flow),
			    dividend_currency = VALUES(dividend_currency),
			    ttm_dividend = VALUES(ttm_dividend),
			    ttm_updated_quarter = VALUES(ttm_updated_quarter),
			    employee_cnt = VALUES(employee_cnt),
			    physical_json = VALUES(physical_json),
			    admission_note = VALUES(admission_note),
			    is_cash_cow = VALUES(is_cash_cow)`,
			c.ID, c.Code, c.Name, c.Alias, uint8(c.Sector), uint16(c.SubSector), c.TotalShares,
			c.ReportCurrency, c.TTMRevenue, grossMargin, roic, roe, c.TTMNetProfit,
			fcf, c.DividendCurrency, c.TTMDividend, c.TTMUpdatedQuarter,
			empCnt, string(physBytes), c.AdmissionNote, c.IsCashCow,
		); err != nil {
			return err
		}
	}
	return tx.Commit()
}

func (s *MySQLStore) GetCompanyEvents() ([]model.CompanyEvent, error) {
	rows, err := s.db.Query(
		`SELECT id, company_id, category, DATE_FORMAT(event_date, '%Y-%m-%d'),
		        fact_summary, owner_take, dividend_per_share, dividend_currency,
		        buyback_cancel_pct, source_name, COALESCE(source_url, ''), status
		   FROM company_events
		  ORDER BY event_date DESC, id DESC`,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make([]model.CompanyEvent, 0)
	for rows.Next() {
		var (
			ev      model.CompanyEvent
			divPS   sql.NullString
			divCcy  sql.NullString
			buyback sql.NullString
		)
		if err := rows.Scan(
			&ev.ID, &ev.CompanyID, &ev.Category, &ev.EventDate,
			&ev.FactSummary, &ev.OwnerTake, &divPS, &divCcy,
			&buyback, &ev.SourceName, &ev.SourceURL, &ev.Status,
		); err != nil {
			return nil, err
		}
		ev.DividendPerShare = ptrFromNullString(divPS)
		ev.DividendCurrency = ptrFromNullString(divCcy)
		ev.BuybackCancelPct = ptrFromNullString(buyback)
		out = append(out, ev)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	if len(out) == 0 {
		return model.DefaultCompanyEvents(), nil
	}
	return out, nil
}

func (s *MySQLStore) SaveCompanyEvents(events []model.CompanyEvent) error {
	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback() }()

	for _, ev := range events {
		divPS := nullStringFromTrimmedPtr(ev.DividendPerShare, false)
		divCcy := nullStringFromTrimmedPtr(ev.DividendCurrency, true)
		buyback := nullStringFromTrimmedPtr(ev.BuybackCancelPct, false)
		var srcURL sql.NullString
		if v := strings.TrimSpace(ev.SourceURL); v != "" {
			srcURL = sql.NullString{String: v, Valid: true}
		}
		status := ev.Status
		if status == "" {
			status = model.EventStatusDraft
		}

		if ev.ID > 0 {
			if _, err = tx.Exec(
				`INSERT INTO company_events (
				    id, company_id, category, event_date, fact_summary, owner_take,
				    dividend_per_share, dividend_currency, buyback_cancel_pct,
				    source_name, source_url, status
				 ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
				 ON DUPLICATE KEY UPDATE
				    company_id = VALUES(company_id),
				    category = VALUES(category),
				    event_date = VALUES(event_date),
				    fact_summary = VALUES(fact_summary),
				    owner_take = VALUES(owner_take),
				    dividend_per_share = VALUES(dividend_per_share),
				    dividend_currency = VALUES(dividend_currency),
				    buyback_cancel_pct = VALUES(buyback_cancel_pct),
				    source_name = VALUES(source_name),
				    source_url = VALUES(source_url),
				    status = VALUES(status)`,
				ev.ID, ev.CompanyID, ev.Category, ev.EventDate, ev.FactSummary, ev.OwnerTake,
				divPS, divCcy, buyback, ev.SourceName, srcURL, status,
			); err != nil {
				return err
			}
		} else {
			if _, err = tx.Exec(
				`INSERT INTO company_events (
				    company_id, category, event_date, fact_summary, owner_take,
				    dividend_per_share, dividend_currency, buyback_cancel_pct,
				    source_name, source_url, status
				 ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
				ev.CompanyID, ev.Category, ev.EventDate, ev.FactSummary, ev.OwnerTake,
				divPS, divCcy, buyback, ev.SourceName, srcURL, status,
			); err != nil {
				return err
			}
		}
	}
	return tx.Commit()
}

func parseDateTimeOrNow(rfc3339Str, dateOnly string) time.Time {
	if rfc3339Str != "" {
		if t, err := time.Parse(time.RFC3339, rfc3339Str); err == nil {
			return t.UTC()
		}
	}
	if dateOnly != "" {
		if t, err := time.Parse("2006-01-02", dateOnly); err == nil {
			return t.UTC()
		}
	}
	return time.Now().UTC()
}
