// Streak rules, in plain words:
//
// Reading & Planning (daily habits):
//   - Current streak = consecutive days done, ending today (if ticked) or
//     yesterday (an unticked *today* never breaks the streak until tomorrow).
//   - "Miss twice" flag: 2+ missed days among the already-finished days of
//     the current Mon..Sun week. Missing once is noise; twice is a signal.
//
// Swim (Sat + Sun only):
//   - A weekend is "perfect" when BOTH Saturday and Sunday are logged.
//   - Current streak = consecutive perfect weekends. A weekend still in
//     progress (it's currently Sat or Sun) never breaks the streak — it
//     either extends it once complete, or breaks it from Monday.

import { addDays, dow, weekMonday, weekendSaturday } from './dates';

export type HabitLog = Record<string, boolean>; // date -> done

export interface StreakInfo {
  current: number;
  best: number;
  total: number;
}

function done(log: HabitLog, date: string): boolean {
  return log[date] === true;
}

export function dailyStreak(log: HabitLog, today: string): StreakInfo {
  // Current: walk back from today if done, else from yesterday.
  let cursor = done(log, today) ? today : addDays(today, -1);
  let current = 0;
  while (done(log, cursor)) {
    current += 1;
    cursor = addDays(cursor, -1);
  }

  // Best + total: scan every logged date.
  const dates = Object.keys(log)
    .filter((d) => log[d] === true && d <= today)
    .sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of dates) {
    run = prev !== null && addDays(prev, 1) === d ? run + 1 : 1;
    if (run > best) best = run;
    prev = d;
  }
  return { current, best: Math.max(best, current), total: dates.length };
}

function perfectWeekend(log: HabitLog, saturday: string): boolean {
  return done(log, saturday) && done(log, addDays(saturday, 1));
}

export function swimStreak(log: HabitLog, today: string): StreakInfo {
  const sat = weekendSaturday(today); // current-or-most-recent weekend
  const weekendInProgress = dow(today) === 6 || dow(today) === 0;

  // Pick the weekend the current streak ends on.
  let start: string;
  if (perfectWeekend(log, sat)) {
    start = sat;
  } else if (weekendInProgress) {
    // This weekend isn't decided yet — judge from the previous one.
    start = addDays(sat, -7);
  } else {
    // Most recent weekend is over and imperfect: streak is broken.
    start = '';
  }

  let current = 0;
  let cursor = start;
  while (cursor && perfectWeekend(log, cursor)) {
    current += 1;
    cursor = addDays(cursor, -7);
  }

  // Best: scan all weekends covered by the log.
  const doneDates = Object.keys(log)
    .filter((d) => log[d] === true && d <= today)
    .sort();
  let best = 0;
  if (doneDates.length > 0) {
    let c = weekendSaturday(doneDates[0]);
    const last = weekendSaturday(today);
    let run = 0;
    while (c <= last) {
      run = perfectWeekend(log, c) ? run + 1 : 0;
      if (run > best) best = run;
      c = addDays(c, 7);
    }
  }
  return { current, best: Math.max(best, current), total: doneDates.length };
}

/**
 * "Miss twice in a week is a signal."
 * Counts misses among finished days of the current Mon..Sun week (today is
 * never counted — it isn't over yet). For swim only weekend days count.
 */
export function missTwiceFlag(log: HabitLog, habit: 'swim' | 'read' | 'plan', today: string): boolean {
  const monday = weekMonday(today);
  let misses = 0;
  for (let d = monday; d < today; d = addDays(d, 1)) {
    const wd = dow(d);
    if (habit === 'swim' && wd !== 6 && wd !== 0) continue;
    if (!done(log, d)) misses += 1;
  }
  return misses >= 2;
}

/** Misses in the finished days of the week, for the weekly digest. */
export function weekMisses(log: HabitLog, habit: 'swim' | 'read' | 'plan', today: string): number {
  const monday = weekMonday(today);
  let misses = 0;
  for (let d = monday; d < today; d = addDays(d, 1)) {
    const wd = dow(d);
    if (habit === 'swim' && wd !== 6 && wd !== 0) continue;
    if (!done(log, d)) misses += 1;
  }
  return misses;
}
