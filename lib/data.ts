// All reads/writes go through here. Every history-altering write also drops
// an audit note — STRIVE allows rule-breaks, it just remembers them.

import { db, ensureSchema } from './db';
import { DEFAULT_TIMES, type EmailTimes } from './cron';
import type { HabitLog } from './streaks';
import { MONTHLY_ITEMS } from './seed';

export async function audit(action: string, detail: string): Promise<void> {
  await ensureSchema();
  await db().execute({
    sql: "INSERT INTO audit (at, action, detail) VALUES (datetime('now'), ?, ?)",
    args: [action, detail],
  });
}

export async function recentAudit(limit = 30) {
  await ensureSchema();
  const r = await db().execute({
    sql: 'SELECT at, action, detail FROM audit ORDER BY id DESC LIMIT ?',
    args: [limit],
  });
  return r.rows.map((row) => ({
    at: String(row.at),
    action: String(row.action),
    detail: String(row.detail),
  }));
}

// --- Scores & snapshots ----------------------------------------------------

export async function getScores(): Promise<Record<string, number>> {
  await ensureSchema();
  const r = await db().execute('SELECT area, score FROM scores');
  const out: Record<string, number> = {};
  for (const row of r.rows) out[String(row.area)] = Number(row.score);
  return out;
}

export async function setScore(area: string, score: number): Promise<void> {
  await ensureSchema();
  await db().execute({
    sql: 'UPDATE scores SET score = ? WHERE area = ?',
    args: [score, area],
  });
}

export interface Snapshot {
  date: string;
  scores: Record<string, number>;
}

export async function getSnapshots(): Promise<Snapshot[]> {
  await ensureSchema();
  const r = await db().execute('SELECT date, scores FROM snapshots ORDER BY date ASC');
  return r.rows.map((row) => ({
    date: String(row.date),
    scores: JSON.parse(String(row.scores)),
  }));
}

export async function saveSnapshot(date: string, scores: Record<string, number>): Promise<void> {
  await ensureSchema();
  await db().execute({
    sql: 'INSERT INTO snapshots (date, scores) VALUES (?, ?) ON CONFLICT(date) DO UPDATE SET scores = excluded.scores',
    args: [date, JSON.stringify(scores)],
  });
}

// --- Quests -----------------------------------------------------------------

export interface Quest {
  id: number;
  quarter: string;
  kind: 'work' | 'life';
  title: string;
  items: { text: string; done: boolean }[];
  status: 'active' | 'archived';
  score: number | null;
}

function rowToQuest(row: Record<string, unknown>): Quest {
  return {
    id: Number(row.id),
    quarter: String(row.quarter),
    kind: String(row.kind) as Quest['kind'],
    title: String(row.title),
    items: JSON.parse(String(row.items)),
    status: String(row.status) as Quest['status'],
    score: row.score === null ? null : Number(row.score),
  };
}

export async function getQuests(status?: 'active' | 'archived'): Promise<Quest[]> {
  await ensureSchema();
  const r = status
    ? await db().execute({ sql: 'SELECT * FROM quests WHERE status = ? ORDER BY quarter DESC, kind', args: [status] })
    : await db().execute('SELECT * FROM quests ORDER BY quarter DESC, kind');
  return r.rows.map((row) => rowToQuest(row as unknown as Record<string, unknown>));
}

export async function updateQuest(
  id: number,
  fields: { title?: string; items?: { text: string; done: boolean }[]; status?: string; score?: number | null }
): Promise<void> {
  await ensureSchema();
  const sets: string[] = [];
  const args: (string | number | null)[] = [];
  if (fields.title !== undefined) {
    sets.push('title = ?');
    args.push(fields.title);
  }
  if (fields.items !== undefined) {
    sets.push('items = ?');
    args.push(JSON.stringify(fields.items));
  }
  if (fields.status !== undefined) {
    sets.push('status = ?');
    args.push(fields.status);
  }
  if (fields.score !== undefined) {
    sets.push('score = ?');
    args.push(fields.score);
  }
  if (sets.length === 0) return;
  args.push(id);
  await db().execute({ sql: `UPDATE quests SET ${sets.join(', ')} WHERE id = ?`, args });
}

export async function createQuest(quarter: string, kind: string, title: string): Promise<void> {
  await ensureSchema();
  await db().execute({
    sql: "INSERT INTO quests (quarter, kind, title, items, status) VALUES (?, ?, ?, '[]', 'active')",
    args: [quarter, kind, title],
  });
}

export function questProgress(q: Quest): number {
  if (q.items.length === 0) return 0;
  return Math.round((q.items.filter((i) => i.done).length / q.items.length) * 100);
}

// --- Habits -----------------------------------------------------------------

export async function getHabitLog(habit: string): Promise<HabitLog> {
  await ensureSchema();
  const r = await db().execute({
    sql: 'SELECT date, done FROM habit_log WHERE habit = ?',
    args: [habit],
  });
  const out: HabitLog = {};
  for (const row of r.rows) out[String(row.date)] = Number(row.done) === 1;
  return out;
}

export async function getAllHabitLogs(): Promise<Record<string, HabitLog>> {
  await ensureSchema();
  const r = await db().execute('SELECT date, habit, done FROM habit_log');
  const out: Record<string, HabitLog> = { swim: {}, read: {}, plan: {} };
  for (const row of r.rows) {
    const h = String(row.habit);
    if (!out[h]) out[h] = {};
    out[h][String(row.date)] = Number(row.done) === 1;
  }
  return out;
}

export async function setHabit(date: string, habit: string, done: boolean, source: string): Promise<void> {
  await ensureSchema();
  const prev = await db().execute({
    sql: 'SELECT done FROM habit_log WHERE date = ? AND habit = ?',
    args: [date, habit],
  });
  const was = prev.rows.length > 0 && Number(prev.rows[0].done) === 1;
  await db().execute({
    sql: 'INSERT INTO habit_log (date, habit, done) VALUES (?, ?, ?) ON CONFLICT(date, habit) DO UPDATE SET done = excluded.done',
    args: [date, habit, done ? 1 : 0],
  });
  // Unticking something that was done is allowed — but noted.
  if (was && !done) {
    await audit('habit-untick', `${habit} on ${date} was unticked (${source})`);
  }
}

// --- Money ------------------------------------------------------------------

export async function getMilestones() {
  await ensureSchema();
  const r = await db().execute('SELECT key, label, target, done FROM milestones ORDER BY target');
  return r.rows.map((row) => ({
    key: String(row.key),
    label: String(row.label),
    target: String(row.target),
    done: Number(row.done) === 1,
  }));
}

export async function setMilestone(key: string, done: boolean): Promise<void> {
  await ensureSchema();
  const prev = await db().execute({ sql: 'SELECT done FROM milestones WHERE key = ?', args: [key] });
  const was = prev.rows.length > 0 && Number(prev.rows[0].done) === 1;
  await db().execute({ sql: 'UPDATE milestones SET done = ? WHERE key = ?', args: [done ? 1 : 0, key] });
  if (was && !done) await audit('milestone-untick', `${key} was unticked`);
}

/** Monthly checklist "auto-resets" because each month is its own row set. */
export async function getMonthly(month: string): Promise<Record<string, boolean>> {
  await ensureSchema();
  const r = await db().execute({ sql: 'SELECT item, done FROM monthly WHERE month = ?', args: [month] });
  const out: Record<string, boolean> = {};
  for (const it of MONTHLY_ITEMS) out[it.key] = false;
  for (const row of r.rows) out[String(row.item)] = Number(row.done) === 1;
  return out;
}

export async function setMonthly(month: string, item: string, done: boolean): Promise<void> {
  await ensureSchema();
  await db().execute({
    sql: 'INSERT INTO monthly (month, item, done) VALUES (?, ?, ?) ON CONFLICT(month, item) DO UPDATE SET done = excluded.done',
    args: [month, item, done ? 1 : 0],
  });
}

// --- Email log + settings ---------------------------------------------------

export async function sentEmailKeys(): Promise<Set<string>> {
  await ensureSchema();
  const r = await db().execute('SELECT key FROM email_log');
  return new Set(r.rows.map((row) => String(row.key)));
}

/** Returns true if we claimed the key (i.e. this send should proceed). */
export async function claimEmailKey(key: string): Promise<boolean> {
  await ensureSchema();
  try {
    await db().execute({
      sql: "INSERT INTO email_log (key, sent_at) VALUES (?, datetime('now'))",
      args: [key],
    });
    return true;
  } catch {
    return false; // already sent — primary key collision
  }
}

export async function getEmailTimes(): Promise<EmailTimes> {
  await ensureSchema();
  const r = await db().execute("SELECT value FROM settings WHERE key = 'email_times'");
  if (r.rows.length === 0) return DEFAULT_TIMES;
  try {
    return { ...DEFAULT_TIMES, ...JSON.parse(String(r.rows[0].value)) };
  } catch {
    return DEFAULT_TIMES;
  }
}

export async function setSetting(key: string, value: string): Promise<void> {
  await ensureSchema();
  await db().execute({
    sql: 'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    args: [key, value],
  });
}
