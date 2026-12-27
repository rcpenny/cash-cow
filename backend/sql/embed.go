package sqlmigrations

import "embed"

// Migrations embeds all ordered schema DDL files (001_...sql, 002_...sql, ...).
// 000_create_database.sql is intentionally excluded because cloud databases are pre-created.
//
//go:embed 00[1-9]_*.sql
var Migrations embed.FS
