// Single-user auth. Two doors, both keyed off APP_SECRET:
//   1. PIN login -> signed session cookie (30 days).
//   2. Signed magic links in emails -> one-tap habit logging or auto-login,
//      no session needed. Signatures are HMAC-SHA256; tap links are scoped
//      to one habit on one date, so a leaked link can't do anything else.

import { createHmac, timingSafeEqual } from 'crypto';

function secret(): string {
  const s = process.env.APP_SECRET;
  if (!s) throw new Error('APP_SECRET is not set');
  return s;
}

export function sign(payload: string): string {
  return createHmac('sha256', secret()).update(payload).digest('hex');
}

export function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

// --- Session cookie -------------------------------------------------------

export const SESSION_COOKIE = 'strive_session';
const SESSION_DAYS = 30;

export function makeSessionCookie(nowMs = Date.now()): string {
  const exp = nowMs + SESSION_DAYS * 86_400_000;
  return `${exp}.${sign(`session:${exp}`)}`;
}

export function validSession(cookie: string | undefined, nowMs = Date.now()): boolean {
  if (!cookie) return false;
  const dot = cookie.indexOf('.');
  if (dot < 0) return false;
  const exp = cookie.slice(0, dot);
  const sig = cookie.slice(dot + 1);
  if (!/^\d+$/.test(exp) || Number(exp) < nowMs) return false;
  return safeEqual(sig, sign(`session:${exp}`));
}

export function checkPin(pin: string): boolean {
  const expected = process.env.APP_PIN || '';
  if (!expected) return false;
  return safeEqual(pin, expected);
}

// --- Magic links ----------------------------------------------------------

export type Habit = 'swim' | 'read' | 'plan';

export function tapSig(habit: Habit, date: string): string {
  return sign(`tap:${habit}:${date}`);
}

export function tapUrl(base: string, habit: Habit, date: string): string {
  return `${base}/api/tap?h=${habit}&d=${date}&s=${tapSig(habit, date)}`;
}

export function validTap(habit: string, date: string, sig: string): boolean {
  if (!['swim', 'read', 'plan'].includes(habit)) return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  return safeEqual(sig, tapSig(habit as Habit, date));
}

/** Auto-login link for email footers; valid 7 days from issue. */
export function loginUrl(base: string, nowMs = Date.now()): string {
  const exp = nowMs + 7 * 86_400_000;
  return `${base}/api/auth/link?e=${exp}&s=${sign(`login:${exp}`)}`;
}

export function validLoginLink(exp: string, sig: string, nowMs = Date.now()): boolean {
  if (!/^\d+$/.test(exp) || Number(exp) < nowMs) return false;
  return safeEqual(sig, sign(`login:${exp}`));
}

export function checkCronSecret(header: string | null): boolean {
  const expected = process.env.CRON_SECRET || '';
  if (!expected || !header) return false;
  return safeEqual(header, `Bearer ${expected}`);
}
