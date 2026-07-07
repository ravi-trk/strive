import { createClient, type Client } from '@libsql/client';

let client: Client | null = null;
let ready: Promise<void> | null = null;

export function db(): Client {
  if (!client) {
    const url = process.env.TURSO_DATABASE_URL || 'file:strive.local.db';
    client = createClient({
      url,
      authToken: process.env.TURSO_AUTH_TOKEN || undefined,
    });
  }
  return client;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS scores (
  area TEXT PRIMARY KEY,
  score INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS snapshots (
  date TEXT PRIMARY KEY,
  scores TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS quests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quarter TEXT NOT NULL,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  items TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  score INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS habit_log (
  date TEXT NOT NULL,
  habit TEXT NOT NULL,
  done INTEGER NOT NULL,
  PRIMARY KEY (date, habit)
);
CREATE TABLE IF NOT EXISTS milestones (
  key TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  target TEXT NOT NULL,
  done INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS monthly (
  month TEXT NOT NULL,
  item TEXT NOT NULL,
  done INTEGER NOT NULL,
  PRIMARY KEY (month, item)
);
CREATE TABLE IF NOT EXISTS email_log (
  key TEXT PRIMARY KEY,
  sent_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL,
  action TEXT NOT NULL,
  detail TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;

export async function ensureSchema(): Promise<void> {
  if (!ready) {
    ready = (async () => {
      const stmts = SCHEMA.split(';')
        .map((s) => s.trim())
        .filter(Boolean);
      for (const s of stmts) await db().execute(s);
      await seedIfEmpty();
    })();
  }
  return ready;
}

import { AREAS, BASELINE, Q3_2026_QUESTS, MILESTONES } from './seed';

async function seedIfEmpty(): Promise<void> {
  const c = db();
  const existing = await c.execute('SELECT COUNT(*) AS n FROM scores');
  if (Number(existing.rows[0].n) > 0) return;

  for (const area of AREAS) {
    await c.execute({
      sql: 'INSERT OR IGNORE INTO scores (area, score) VALUES (?, ?)',
      args: [area, BASELINE[area]],
    });
  }
  // The Oct 2025 baseline is also the first snapshot, so trends start there.
  await c.execute({
    sql: 'INSERT OR IGNORE INTO snapshots (date, scores) VALUES (?, ?)',
    args: ['2025-10-04', JSON.stringify(BASELINE)],
  });
  for (const q of Q3_2026_QUESTS) {
    await c.execute({
      sql: 'INSERT INTO quests (quarter, kind, title, items, status) VALUES (?, ?, ?, ?, ?)',
      args: [q.quarter, q.kind, q.title, JSON.stringify(q.items), 'active'],
    });
  }
  for (const m of MILESTONES) {
    await c.execute({
      sql: 'INSERT OR IGNORE INTO milestones (key, label, target, done) VALUES (?, ?, ?, 0)',
      args: [m.key, m.label, m.target],
    });
  }
}
