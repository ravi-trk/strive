// The email decision engine. Pure: given the current IST moment, the app
// state, the configured times and the set of already-sent keys, it returns
// exactly which emails should go out right now. The cron endpoint can be
// hit as often as you like (or twice by accident) — every email has a
// unique key and a key is only ever sent once.

import { addDays, firstSaturday, hm, parts, type IstNow } from './dates';

export interface EmailTimes {
  swim: string; // "08:30" — Sat & Sun swim reminder
  evening: string; // "21:00" — daily reading/planning nudge
  digest: string; // "18:30" — Sunday weekly digest
  stockEve: string; // "18:00" — Friday before Stock Day
  monthly: string; // "09:00" — first Saturday re-score + close
}

export const DEFAULT_TIMES: EmailTimes = {
  swim: '08:30',
  evening: '21:00',
  digest: '18:30',
  stockEve: '18:00',
  monthly: '09:00',
};

// How long past its scheduled time a trigger stays valid. Keeps a late
// cron tick useful, but never sends a "morning" email in the evening.
const WINDOW_MINUTES: Record<TriggerType, number> = {
  swim: 180, // 8:30 reminder pointless after the 11:30 session ends
  evening: 179, // 21:00 .. 23:59
  digest: 330, // 18:30 .. 23:59 Sunday
  stockEve: 359, // 18:00 .. 23:59 Friday
  monthly: 300, // 9:00 .. 14:00 first Saturday
};

export type TriggerType = 'swim' | 'evening' | 'digest' | 'stockEve' | 'monthly';

export interface Trigger {
  type: TriggerType;
  /** Idempotency key — one email per key, ever. */
  key: string;
  date: string;
}

export interface TodayState {
  /** Today's habit log so far. */
  swimDone: boolean;
  readDone: boolean;
  planDone: boolean;
}

function inWindow(now: IstNow, time: string, type: TriggerType): boolean {
  const start = hm(time);
  return now.minutes >= start && now.minutes <= start + WINDOW_MINUTES[type];
}

/** Is `date` the first Saturday of its month? */
export function isFirstSaturday(date: string): boolean {
  const { y, m } = parts(date);
  return firstSaturday(y, m) === date;
}

/** Is tomorrow the first Saturday of a month? (true on Stock Day eve) */
export function isStockDayEve(date: string): boolean {
  return isFirstSaturday(addDays(date, 1));
}

export function dueTriggers(
  now: IstNow,
  state: TodayState,
  times: EmailTimes,
  alreadySent: Set<string>
): Trigger[] {
  const out: Trigger[] = [];
  const d = now.date;
  const isSat = now.dow === 6;
  const isSun = now.dow === 0;

  // Sat & Sun swim reminder — skipped if the swim is already logged.
  if ((isSat || isSun) && inWindow(now, times.swim, 'swim') && !state.swimDone) {
    out.push({ type: 'swim', key: `swim:${d}`, date: d });
  }

  // Daily evening nudge — only if reading or planning is still unticked.
  if (inWindow(now, times.evening, 'evening') && (!state.readDone || !state.planDone)) {
    out.push({ type: 'evening', key: `evening:${d}`, date: d });
  }

  // Sunday weekly digest — always.
  if (isSun && inWindow(now, times.digest, 'digest')) {
    out.push({ type: 'digest', key: `digest:${d}`, date: d });
  }

  // Friday before the first Saturday: "Tomorrow is Stock Day".
  if (isStockDayEve(d) && inWindow(now, times.stockEve, 'stockEve')) {
    out.push({ type: 'stockEve', key: `stockeve:${d}`, date: d });
  }

  // First Saturday: monthly re-score + month-end close reminder.
  if (isFirstSaturday(d) && inWindow(now, times.monthly, 'monthly')) {
    out.push({ type: 'monthly', key: `monthly:${d.slice(0, 7)}`, date: d });
  }

  return out.filter((t) => !alreadySent.has(t.key));
}
