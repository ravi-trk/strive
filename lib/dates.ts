// All date logic in STRIVE runs on IST (Asia/Kolkata, UTC+05:30, no DST).
// Dates are passed around as "YYYY-MM-DD" strings; the conversion from real
// time to an IST date happens in exactly one place (istNow) so nothing else
// ever touches the server's local timezone.

export const IST_OFFSET_MINUTES = 330;

export interface IstNow {
  /** IST calendar date, YYYY-MM-DD */
  date: string;
  /** 0=Sunday .. 6=Saturday, in IST */
  dow: number;
  /** minutes since IST midnight, 0..1439 */
  minutes: number;
  year: number;
  month: number; // 1..12
  day: number;
}

export function istNow(utcMs: number): IstNow {
  const shifted = new Date(utcMs + IST_OFFSET_MINUTES * 60_000);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth() + 1;
  const day = shifted.getUTCDate();
  return {
    date: fmt(year, month, day),
    dow: shifted.getUTCDay(),
    minutes: shifted.getUTCHours() * 60 + shifted.getUTCMinutes(),
    year,
    month,
    day,
  };
}

export function fmt(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function parts(date: string): { y: number; m: number; d: number } {
  const [y, m, d] = date.split('-').map(Number);
  return { y, m, d };
}

/** Day of week for a YYYY-MM-DD string. 0=Sunday .. 6=Saturday. */
export function dow(date: string): number {
  const { y, m, d } = parts(date);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function addDays(date: string, n: number): string {
  const { y, m, d } = parts(date);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return fmt(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

export function daysBetween(a: string, b: string): number {
  const pa = parts(a);
  const pb = parts(b);
  const ma = Date.UTC(pa.y, pa.m - 1, pa.d);
  const mb = Date.UTC(pb.y, pb.m - 1, pb.d);
  return Math.round((mb - ma) / 86_400_000);
}

/** "HH:MM" -> minutes since midnight. */
export function hm(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

/** First Saturday of a month (Stock Day). Returns YYYY-MM-DD. */
export function firstSaturday(year: number, month: number): string {
  const firstDow = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const day = 1 + ((6 - firstDow + 7) % 7);
  return fmt(year, month, day);
}

/** Monday of the ISO week containing `date`. Weeks run Mon..Sun. */
export function weekMonday(date: string): string {
  const d = dow(date); // 0=Sun..6=Sat
  const back = d === 0 ? 6 : d - 1;
  return addDays(date, -back);
}

/**
 * Saturday of the weekend "attached to" `date` for swim-streak purposes:
 * for Sat/Sun this is the current weekend; for Mon..Fri it is the most
 * recent past weekend.
 */
export function weekendSaturday(date: string): string {
  const d = dow(date);
  if (d === 6) return date; // Saturday
  if (d === 0) return addDays(date, -1); // Sunday
  return addDays(date, -(d + 1)); // Mon(1) -> -2 ... Fri(5) -> -6
}

/** Quarter label like "2026-Q3" for an IST date. */
export function quarterOf(date: string): string {
  const { y, m } = parts(date);
  return `${y}-Q${Math.floor((m - 1) / 3) + 1}`;
}

export function quarterMonths(quarter: string): { y: number; months: number[] } {
  const [ys, qs] = quarter.split('-Q');
  const q = Number(qs);
  return { y: Number(ys), months: [q * 3 - 2, q * 3 - 1, q * 3] };
}

export function nextQuarter(quarter: string): string {
  const [ys, qs] = quarter.split('-Q');
  let y = Number(ys);
  let q = Number(qs) + 1;
  if (q > 4) {
    q = 1;
    y += 1;
  }
  return `${y}-Q${q}`;
}

/** Last calendar day of a quarter, YYYY-MM-DD. */
export function quarterEnd(quarter: string): string {
  const { y, months } = quarterMonths(quarter);
  const lastMonth = months[2];
  const lastDay = new Date(Date.UTC(y, lastMonth, 0)).getUTCDate();
  return fmt(y, lastMonth, lastDay);
}

export function monthKey(date: string): string {
  return date.slice(0, 7); // YYYY-MM
}

/** Human-friendly IST date like "Sat 11 Jul". */
export function pretty(date: string): string {
  const { y, m, d } = parts(date);
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${names[dow(date)]} ${d} ${months[m - 1]}`;
}
