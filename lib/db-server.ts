import 'server-only';
import Database from 'better-sqlite3';
import path from 'path';
import { nanoid } from 'nanoid';

const dbPath = path.join(process.cwd(), 'urls.db');
const db = new Database(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS urls (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    short_code TEXT UNIQUE NOT NULL,
    original_url TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    click_count INTEGER DEFAULT 0
  );
  
  CREATE INDEX IF NOT EXISTS idx_short_code ON urls(short_code);
  CREATE INDEX IF NOT EXISTS idx_original_url ON urls(original_url);
`);

const insertUrlStmt = db.prepare(`
  INSERT INTO urls (short_code, original_url)
  VALUES (?, ?)
`);

const getUrlByCodeStmt = db.prepare(`
  SELECT original_url, click_count
  FROM urls
  WHERE short_code = ?
`);

const getUrlByOriginalStmt = db.prepare(`
  SELECT short_code
  FROM urls
  WHERE original_url = ?
`);

const incrementClickCountStmt = db.prepare(`
  UPDATE urls
  SET click_count = click_count + 1
  WHERE short_code = ?
`);

export interface UrlEntry {
  id?: number;
  short_code: string;
  original_url: string;
  created_at?: string;
  click_count?: number;
}

function generateShortCode(length: number = 7): string {
  return nanoid(length);
}

export function createShortUrl(originalUrl: string): string {
  const existing = getUrlByOriginalStmt.get(originalUrl) as { short_code: string } | undefined;

  if (existing) {
    return existing.short_code;
  }

  let shortCode: string;
  let attempts = 0;
  const maxAttempts = 10;

  while (attempts < maxAttempts) {
    shortCode = generateShortCode();

    try {
      insertUrlStmt.run(shortCode, originalUrl);
      return shortCode;
    } catch (error: unknown) {
      if (error && typeof error === 'object' && 'code' in error && error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        attempts++;
        continue;
      }
      throw error;
    }
  }

  shortCode = generateShortCode(10);
  insertUrlStmt.run(shortCode, originalUrl);
  return shortCode;
}

export function getOriginalUrl(shortCode: string): string | null {
  const result = getUrlByCodeStmt.get(shortCode) as { original_url: string, click_count: number } | undefined;

  if (result) {
    setImmediate(() => {
      try {
        incrementClickCountStmt.run(shortCode);
      } catch (error) {
        console.error('Failed to increment click count:', error);
      }
    });

    return result.original_url;
  }

  return null;
}

export function getUrlStats(shortCode: string): UrlEntry | null {
  const stmt = db.prepare('SELECT * FROM urls WHERE short_code = ?');
  const result = stmt.get(shortCode) as UrlEntry | undefined;
  return result || null;
}

export function getAllUrls(limit: number = 100): UrlEntry[] {
  const stmt = db.prepare('SELECT * FROM urls ORDER BY created_at DESC LIMIT ?');
  return stmt.all(limit) as UrlEntry[];
}

export function deleteUrl(shortCode: string): boolean {
  const stmt = db.prepare('DELETE FROM urls WHERE short_code = ?');
  const result = stmt.run(shortCode);
  return result.changes > 0;
}

process.on('exit', () => db.close());
process.on('SIGINT', () => {
  db.close();
  process.exit(0);
});
process.on('SIGTERM', () => {
  db.close();
  process.exit(0);
});

export default db;