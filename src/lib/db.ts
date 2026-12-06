import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

/* The catalog is static and lives in src/data — it is read-heavy and never
   mutated at runtime. SQLite holds only the things that change: accounts,
   login codes, enquiries, the conversations they open, and newsletter signups.
   node:sqlite is a Node builtin, so there is no dependency, no native build
   step and no service to run. */

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  phone         TEXT NOT NULL UNIQUE,      -- E.164, digits only, no '+'
  name          TEXT,
  email         TEXT,
  size_uk       REAL,
  width         TEXT,
  created_at    TEXT NOT NULL,
  last_seen_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS otp_codes (
  id          TEXT PRIMARY KEY,
  phone       TEXT NOT NULL,
  code_hash   TEXT NOT NULL,
  expires_at  INTEGER NOT NULL,
  attempts    INTEGER NOT NULL DEFAULT 0,
  consumed    INTEGER NOT NULL DEFAULT 0,
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_otp_phone ON otp_codes(phone, created_at);

CREATE TABLE IF NOT EXISTS enquiries (
  id           TEXT PRIMARY KEY,
  reference    TEXT NOT NULL UNIQUE,
  user_id      TEXT REFERENCES users(id) ON DELETE SET NULL,
  name         TEXT,
  phone        TEXT,
  email        TEXT,
  channel      TEXT NOT NULL,              -- whatsapp | email | both
  message      TEXT,
  status       TEXT NOT NULL DEFAULT 'new',
  created_at   TEXT NOT NULL,
  delivery     TEXT NOT NULL DEFAULT '{}'  -- JSON receipt from the adapters
);
CREATE INDEX IF NOT EXISTS idx_enq_user ON enquiries(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS enquiry_items (
  id           TEXT PRIMARY KEY,
  enquiry_id   TEXT NOT NULL REFERENCES enquiries(id) ON DELETE CASCADE,
  sku          TEXT NOT NULL,
  style_name   TEXT NOT NULL,
  color_name   TEXT NOT NULL,
  size_uk      TEXT,
  width        TEXT,
  pairs        INTEGER NOT NULL DEFAULT 1,
  price        INTEGER NOT NULL,
  currency     TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_items_enq ON enquiry_items(enquiry_id);

/* A cart sent to the shop opens a conversation. It is the system of record for
   the exchange; WhatsApp and email are mirrors of it, not the other way round. */
CREATE TABLE IF NOT EXISTS conversations (
  id               TEXT PRIMARY KEY,
  reference        TEXT NOT NULL UNIQUE,   -- same code the customer sees on WhatsApp
  user_id          TEXT REFERENCES users(id) ON DELETE CASCADE,
  subject          TEXT NOT NULL,
  status           TEXT NOT NULL DEFAULT 'open',   -- open | answered | closed
  created_at       TEXT NOT NULL,
  updated_at       TEXT NOT NULL,
  last_author      TEXT NOT NULL DEFAULT 'customer',
  customer_unread  INTEGER NOT NULL DEFAULT 0,
  business_unread  INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_conv_user ON conversations(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_conv_updated ON conversations(updated_at DESC);

CREATE TABLE IF NOT EXISTS messages (
  id               TEXT PRIMARY KEY,
  conversation_id  TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  author           TEXT NOT NULL,          -- customer | business
  author_name      TEXT,
  kind             TEXT NOT NULL DEFAULT 'text',   -- text | cart
  body             TEXT NOT NULL,
  payload          TEXT,                   -- JSON cart snapshot for kind = 'cart'
  created_at       TEXT NOT NULL,
  delivery         TEXT NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS idx_msg_conv ON messages(conversation_id, created_at);

CREATE TABLE IF NOT EXISTS newsletter_signups (
  email       TEXT PRIMARY KEY,
  created_at  TEXT NOT NULL
);
`;

/* Idempotent column add, so a database created before a schema change keeps
   working without a migration tool. */
function ensureColumn(handle: DatabaseSync, table: string, column: string, ddl: string): void {
  const cols = handle.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (!cols.some((c) => c.name === column)) {
    handle.exec(`ALTER TABLE ${table} ADD COLUMN ${ddl}`);
  }
}

function open(): DatabaseSync {
  const dir = path.join(process.cwd(), 'data');
  fs.mkdirSync(dir, { recursive: true });
  // A build runs many workers against one file; wait for the lock rather than
  // throwing "database is locked".
  const handle = new DatabaseSync(path.join(dir, 'solevista.db'), { timeout: 8000 });
  handle.exec(SCHEMA);
  ensureColumn(handle, 'enquiries', 'conversation_id', 'conversation_id TEXT');
  return handle;
}

/* Survive Next's dev-server hot reload without leaking handles. */
const g = globalThis as unknown as { __solevistaDb?: DatabaseSync };

function handle(): DatabaseSync {
  return g.__solevistaDb ?? (g.__solevistaDb = open());
}

/* Opened on first query, never on import. `next build` imports every route to
   collect its config; opening the file there would have every build worker
   racing for the same write lock before a single request exists. */
export const db: DatabaseSync = new Proxy({} as DatabaseSync, {
  get(_target, prop) {
    const real = handle() as unknown as Record<string | symbol, unknown>;
    const value = real[prop];
    return typeof value === 'function' ? (value as (...a: unknown[]) => unknown).bind(real) : value;
  },
});

export function uid(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

/* node:sqlite returns Record<string, SQLOutputValue> rows with a *null
   prototype*. Those cannot be handed to a client component — React rejects
   anything that is not a plain object. Spreading here fixes the prototype once,
   and keeps the cast in one place instead of scattering `as unknown as T`
   through the call sites. */
type Param = string | number | bigint | null | Uint8Array;

export function queryOne<T>(sql: string, ...params: Param[]): T | undefined {
  const row = db.prepare(sql).get(...params);
  return row === undefined ? undefined : ({ ...row } as T);
}

export function queryAll<T>(sql: string, ...params: Param[]): T[] {
  return db.prepare(sql).all(...params).map((row) => ({ ...row }) as T);
}

export function execute(sql: string, ...params: Param[]): void {
  db.prepare(sql).run(...params);
}
