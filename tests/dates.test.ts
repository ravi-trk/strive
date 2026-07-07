import { describe, expect, it } from 'vitest';
import {
  addDays,
  dow,
  firstSaturday,
  istNow,
  nextQuarter,
  quarterEnd,
  quarterOf,
  weekMonday,
  weekendSaturday,
} from '@/lib/dates';

describe('firstSaturday — all 12 months of 2026', () => {
  const expected: Record<number, string> = {
    1: '2026-01-03',
    2: '2026-02-07',
    3: '2026-03-07',
    4: '2026-04-04',
    5: '2026-05-02',
    6: '2026-06-06',
    7: '2026-07-04',
    8: '2026-08-01', // August 2026 starts on a Saturday — the tricky one
    9: '2026-09-05',
    10: '2026-10-03',
    11: '2026-11-07',
    12: '2026-12-05',
  };
  for (let m = 1; m <= 12; m++) {
    it(`month ${m} -> ${expected[m]}`, () => {
      const fs = firstSaturday(2026, m);
      expect(fs).toBe(expected[m]);
      expect(dow(fs)).toBe(6);
      expect(Number(fs.slice(8))).toBeLessThanOrEqual(7);
    });
  }

  it('handles months where day 1 is a Sunday (Feb/Mar 2026)', () => {
    expect(dow('2026-02-01')).toBe(0);
    expect(firstSaturday(2026, 2)).toBe('2026-02-07');
  });
});

describe('istNow — IST midnight edges', () => {
  it('18:29:59 UTC is still the same IST day (23:59 IST)', () => {
    const t = Date.UTC(2026, 6, 7, 18, 29, 59);
    const n = istNow(t);
    expect(n.date).toBe('2026-07-07');
    expect(n.minutes).toBe(23 * 60 + 59);
  });

  it('18:30:00 UTC crosses to the next IST day (00:00 IST)', () => {
    const t = Date.UTC(2026, 6, 7, 18, 30, 0);
    const n = istNow(t);
    expect(n.date).toBe('2026-07-08');
    expect(n.minutes).toBe(0);
  });

  it('IST midnight across a month boundary', () => {
    const n = istNow(Date.UTC(2026, 6, 31, 18, 30, 0)); // Jul 31 18:30Z
    expect(n.date).toBe('2026-08-01');
    expect(n.dow).toBe(6); // Saturday
  });

  it('IST midnight across a year boundary', () => {
    const n = istNow(Date.UTC(2026, 11, 31, 18, 30, 0));
    expect(n.date).toBe('2027-01-01');
  });

  it('morning in IST while still previous evening in UTC-land makes no difference', () => {
    const n = istNow(Date.UTC(2026, 6, 11, 3, 0, 0)); // 08:30 IST Sat
    expect(n.date).toBe('2026-07-11');
    expect(n.dow).toBe(6);
    expect(n.minutes).toBe(8 * 60 + 30);
  });
});

describe('week & weekend helpers', () => {
  it('weekMonday for each day of a week', () => {
    expect(weekMonday('2026-07-06')).toBe('2026-07-06'); // Mon
    expect(weekMonday('2026-07-09')).toBe('2026-07-06'); // Thu
    expect(weekMonday('2026-07-11')).toBe('2026-07-06'); // Sat
    expect(weekMonday('2026-07-12')).toBe('2026-07-06'); // Sun belongs to same week
  });

  it('weekendSaturday: Sat/Sun map to current weekend, Mon-Fri to previous', () => {
    expect(weekendSaturday('2026-07-11')).toBe('2026-07-11'); // Sat
    expect(weekendSaturday('2026-07-12')).toBe('2026-07-11'); // Sun
    expect(weekendSaturday('2026-07-13')).toBe('2026-07-11'); // Mon -> past weekend
    expect(weekendSaturday('2026-07-17')).toBe('2026-07-11'); // Fri -> past weekend
  });

  it('addDays crosses month and year boundaries', () => {
    expect(addDays('2026-07-31', 1)).toBe('2026-08-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28'); // 2026 not a leap year
  });
});

describe('quarters', () => {
  it('maps dates to quarters', () => {
    expect(quarterOf('2026-07-07')).toBe('2026-Q3');
    expect(quarterOf('2026-09-30')).toBe('2026-Q3');
    expect(quarterOf('2026-10-01')).toBe('2026-Q4');
  });
  it('quarter end and succession', () => {
    expect(quarterEnd('2026-Q3')).toBe('2026-09-30');
    expect(quarterEnd('2026-Q4')).toBe('2026-12-31');
    expect(nextQuarter('2026-Q4')).toBe('2027-Q1');
  });
});
