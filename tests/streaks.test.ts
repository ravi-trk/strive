import { describe, expect, it } from 'vitest';
import { dailyStreak, missTwiceFlag, swimStreak, type HabitLog } from '@/lib/streaks';

function log(...dates: string[]): HabitLog {
  const out: HabitLog = {};
  for (const d of dates) out[d] = true;
  return out;
}

describe('dailyStreak (reading / planning)', () => {
  it('counts consecutive days ending today', () => {
    const l = log('2026-07-05', '2026-07-06', '2026-07-07');
    expect(dailyStreak(l, '2026-07-07').current).toBe(3);
  });

  it('an unticked TODAY does not break the streak (until tomorrow)', () => {
    const l = log('2026-07-04', '2026-07-05', '2026-07-06');
    // Today (07-07) not ticked yet — streak still stands at 3.
    expect(dailyStreak(l, '2026-07-07').current).toBe(3);
    // But by tomorrow, yesterday's miss is real: streak breaks.
    expect(dailyStreak(l, '2026-07-08').current).toBe(0);
  });

  it('a gap before yesterday breaks the streak', () => {
    const l = log('2026-07-03', '2026-07-04', '2026-07-06', '2026-07-07');
    expect(dailyStreak(l, '2026-07-07').current).toBe(2);
  });

  it('best and total scan full history', () => {
    const l = log('2026-06-01', '2026-06-02', '2026-06-03', '2026-06-04', '2026-07-06', '2026-07-07');
    const s = dailyStreak(l, '2026-07-07');
    expect(s.best).toBe(4);
    expect(s.total).toBe(6);
    expect(s.current).toBe(2);
  });

  it('streak across a month boundary', () => {
    const l = log('2026-07-30', '2026-07-31', '2026-08-01', '2026-08-02');
    expect(dailyStreak(l, '2026-08-02').current).toBe(4);
  });

  it('explicit false entries count as not done', () => {
    const l: HabitLog = { '2026-07-06': true, '2026-07-05': false, '2026-07-04': true };
    expect(dailyStreak(l, '2026-07-06').current).toBe(1);
  });

  it('empty log', () => {
    expect(dailyStreak({}, '2026-07-07')).toEqual({ current: 0, best: 0, total: 0 });
  });
});

describe('swimStreak (perfect weekends)', () => {
  it('both weekend days done = 1 perfect weekend', () => {
    const l = log('2026-07-11', '2026-07-12'); // Sat + Sun
    expect(swimStreak(l, '2026-07-13').current).toBe(1); // Monday after
  });

  it('only Saturday done = weekend not perfect, streak 0 from Monday', () => {
    const l = log('2026-07-11');
    expect(swimStreak(l, '2026-07-13').current).toBe(0);
  });

  it('perfect-weekend streak ACROSS a month boundary (weekend spans Oct 31 + Nov 1)', () => {
    const l = log(
      '2026-10-24', '2026-10-25', // weekend fully in Oct
      '2026-10-31', '2026-11-01', // weekend spanning Oct -> Nov
      '2026-11-07', '2026-11-08'  // weekend fully in Nov
    );
    expect(swimStreak(l, '2026-11-09').current).toBe(3);
  });

  it('consecutive weekends across Jul -> Aug 2026', () => {
    const l = log('2026-07-25', '2026-07-26', '2026-08-01', '2026-08-02');
    expect(swimStreak(l, '2026-08-03').current).toBe(2);
  });

  it('weekend in progress does not break the streak (Saturday, nothing logged yet)', () => {
    const l = log('2026-07-04', '2026-07-05'); // last weekend perfect
    // Today is Sat 11th, swim not logged yet -> still 1, not 0.
    expect(swimStreak(l, '2026-07-11').current).toBe(1);
  });

  it('weekend in progress on Sunday with Saturday missed still shows previous streak', () => {
    const l = log('2026-07-04', '2026-07-05');
    // Sun 12th, Saturday was missed. Weekend can no longer be perfect but is
    // not over — the break lands on Monday, not mid-weekend.
    expect(swimStreak(l, '2026-07-12').current).toBe(1);
    expect(swimStreak(l, '2026-07-13').current).toBe(0); // Monday: now it's real
  });

  it('current weekend completes the streak immediately on Sunday', () => {
    const l = log('2026-07-04', '2026-07-05', '2026-07-11', '2026-07-12');
    expect(swimStreak(l, '2026-07-12').current).toBe(2);
  });

  it('a skipped weekend resets the chain', () => {
    const l = log('2026-06-27', '2026-06-28', '2026-07-11', '2026-07-12');
    const s = swimStreak(l, '2026-07-13');
    expect(s.current).toBe(1);
    expect(s.best).toBe(1);
    expect(s.total).toBe(4);
  });

  it('best streak counts a longer past run', () => {
    const l = log(
      '2026-05-02', '2026-05-03',
      '2026-05-09', '2026-05-10',
      '2026-05-16', '2026-05-17',
      '2026-06-06', '2026-06-07'
    );
    const s = swimStreak(l, '2026-06-08');
    expect(s.best).toBe(3);
    expect(s.current).toBe(1);
  });
});

describe('miss-twice-in-a-week flag', () => {
  it('one miss is noise', () => {
    // Week of Mon 2026-07-06. Today Thu 09. Mon done, Tue missed, Wed done.
    const l = log('2026-07-06', '2026-07-08');
    expect(missTwiceFlag(l, 'read', '2026-07-09')).toBe(false);
  });

  it('two misses is a signal', () => {
    // Mon done, Tue missed, Wed missed. Today Thu.
    const l = log('2026-07-06');
    expect(missTwiceFlag(l, 'read', '2026-07-09')).toBe(true);
  });

  it('today never counts as a miss', () => {
    // Tue missed; today (Wed) unticked — that's 1 finished-day miss, no flag.
    const l = log('2026-07-06');
    expect(missTwiceFlag(l, 'read', '2026-07-08')).toBe(false);
  });

  it('flag resets on Monday (new week)', () => {
    const l = log('2026-07-06'); // last week a mess, but it's Monday now
    expect(missTwiceFlag(l, 'read', '2026-07-13')).toBe(false);
  });

  it('swim only counts weekend days', () => {
    // Today Mon 13th; Sat 11 + Sun 12 both missed -> 2 weekend misses... but
    // those belong to LAST week (Mon 6 - Sun 12). New week has no weekend
    // days finished yet.
    expect(missTwiceFlag({}, 'swim', '2026-07-13')).toBe(false);
    // On Sunday 12th (same week), only Saturday is finished -> 1 miss.
    expect(missTwiceFlag({}, 'swim', '2026-07-12')).toBe(false);
  });
});
