import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DB_PATH = process.env.DB_PATH || './data/platform.db';

// Ensure data directory exists
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(DB_PATH);

// Enable WAL mode for better concurrent performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Initialize schema
db.exec(`
  CREATE TABLE IF NOT EXISTS accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    platform TEXT NOT NULL,
    name TEXT NOT NULL,
    external_id TEXT NOT NULL DEFAULT '',
    credentials TEXT NOT NULL DEFAULT '{}',
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS metric_cache (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    account_id INTEGER NOT NULL,
    date_from TEXT NOT NULL,
    date_to TEXT NOT NULL,
    metric_type TEXT NOT NULL,
    data TEXT NOT NULL,
    cached_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_metric_cache_lookup
    ON metric_cache(account_id, date_from, date_to, metric_type);
`);

export default db;

// --- Account helpers ---
export function getAccounts(platform?: string) {
  if (platform) {
    return db.prepare('SELECT * FROM accounts WHERE platform = ? ORDER BY name').all(platform);
  }
  return db.prepare('SELECT * FROM accounts ORDER BY platform, name').all();
}

export function getAccount(id: number) {
  return db.prepare('SELECT * FROM accounts WHERE id = ?').get(id);
}

export function createAccount(data: {
  platform: string;
  name: string;
  externalId?: string;
  credentials?: Record<string, string>;
}) {
  const stmt = db.prepare(`
    INSERT INTO accounts (platform, name, external_id, credentials)
    VALUES (?, ?, ?, ?)
  `);
  const result = stmt.run(
    data.platform,
    data.name,
    data.externalId || '',
    JSON.stringify(data.credentials || {})
  );
  return result.lastInsertRowid;
}

export function updateAccount(id: number, data: {
  name?: string;
  externalId?: string;
  credentials?: Record<string, string>;
  isActive?: boolean;
}) {
  const fields: string[] = [];
  const values: unknown[] = [];

  if (data.name !== undefined) { fields.push('name = ?'); values.push(data.name); }
  if (data.externalId !== undefined) { fields.push('external_id = ?'); values.push(data.externalId); }
  if (data.credentials !== undefined) { fields.push('credentials = ?'); values.push(JSON.stringify(data.credentials)); }
  if (data.isActive !== undefined) { fields.push('is_active = ?'); values.push(data.isActive ? 1 : 0); }

  fields.push('updated_at = datetime(\'now\')');
  values.push(id);

  db.prepare(`UPDATE accounts SET ${fields.join(', ')} WHERE id = ?`).run(...values);
}

export function deleteAccount(id: number) {
  db.prepare('DELETE FROM accounts WHERE id = ?').run(id);
}

// --- Cache helpers ---
const CACHE_TTL_MINUTES = 30;

export function getCachedMetrics(accountId: number, dateFrom: string, dateTo: string, metricType: string) {
  const row = db.prepare(`
    SELECT data, cached_at FROM metric_cache
    WHERE account_id = ? AND date_from = ? AND date_to = ? AND metric_type = ?
    ORDER BY cached_at DESC LIMIT 1
  `).get(accountId, dateFrom, dateTo, metricType) as { data: string; cached_at: string } | undefined;

  if (!row) return null;

  const cachedAt = new Date(row.cached_at).getTime();
  const now = Date.now();
  if ((now - cachedAt) > CACHE_TTL_MINUTES * 60 * 1000) return null; // expired

  try {
    return JSON.parse(row.data);
  } catch {
    return null;
  }
}

export function setCachedMetrics(
  accountId: number,
  dateFrom: string,
  dateTo: string,
  metricType: string,
  data: unknown
) {
  // Delete old cache entries for same key
  db.prepare(`
    DELETE FROM metric_cache
    WHERE account_id = ? AND date_from = ? AND date_to = ? AND metric_type = ?
  `).run(accountId, dateFrom, dateTo, metricType);

  db.prepare(`
    INSERT INTO metric_cache (account_id, date_from, date_to, metric_type, data)
    VALUES (?, ?, ?, ?, ?)
  `).run(accountId, dateFrom, dateTo, metricType, JSON.stringify(data));
}

// --- Settings helpers ---
export function getSetting(key: string): string | null {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined;
  return row ? row.value : null;
}

export function setSetting(key: string, value: string) {
  db.prepare(`
    INSERT INTO settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')
  `).run(key, value);
}
