import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TIMES,
  dueTriggers,
  isFirstSaturday,
  isStockDayEve,
  type TodayState,
  type Trigger,
} from '@/lib/cron';
import { IST_OFFSET_MINUTES, istNow } from '@/lib/dates';

/** Build the IstNow for an IST wall-clock moment (exercises the real conversion). */
function at(date: string, time: string) {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  return istNow(Date.UTC(y, m - 1, d, hh, mm) - IST_OFFSET_MINUTES * 60_000);
}

const NONE: TodayState = { swimDone: false, readDone: false, planDone: false };
const ALL: TodayState = { swimDone: true, readDone: true, planDone: true };

describe('trigger windows and conditions', () => {
  it('swim reminder fires Sat 08:30, not 08:29, not after 11:30', () => {
    const sent = new Set<string>();
    expect(dueTriggers(at('2026-07-11', '08:29'), NONE, DEFAULT_TIMES, sent)).toEqual([]);
    expect(dueTriggers(at('2026-07-11', '08:30'), NONE, DEFAULT_TIMES, sent).map((t) => t.key)).toContain(
      'swim:2026-07-11'
    );
    expect(dueTriggers(at('2026-07-11', '11:31'), NONE, DEFAULT_TIMES, sent)).toEqual([]);
  });

  it('swim reminder is skipped when swim already logged', () => {
    const state = { ...NONE, swimDone: true };
    expect(dueTriggers(at('2026-07-11', '08:30'), state, DEFAULT_TIMES, new Set())).toEqual([]);
  });

  it('no swim reminder on weekdays', () => {
    expect(dueTriggers(at('2026-07-08', '08:30'), NONE, DEFAULT_TIMES, new Set())).toEqual([]);
  });

  it('evening nudge only fires when reading or planning is unticked', () => {
    expect(dueTriggers(at('2026-07-08', '21:00'), ALL, DEFAULT_TIMES, new Set())).toEqual([]);
    const partial = { ...ALL, planDone: false };
    expect(dueTriggers(at('2026-07-08', '21:00'), partial, DEFAULT_TIMES, new Set()).map((t) => t.type)).toEqual([
      'evening',
    ]);
  });

  it('digest fires Sunday 18:30 only', () => {
    expect(dueTriggers(at('2026-07-12', '18:30'), ALL, DEFAULT_TIMES, new Set()).map((t) => t.type)).toEqual([
      'digest',
    ]);
    expect(dueTriggers(at('2026-07-11', '18:30'), ALL, DEFAULT_TIMES, new Set())).toEqual([]);
  });

  it('already-sent keys are never returned again', () => {
    const sent = new Set(['digest:2026-07-12']);
    expect(dueTriggers(at('2026-07-12', '19:00'), ALL, DEFAULT_TIMES, sent)).toEqual([]);
  });

  it('respects custom times from settings', () => {
    const times = { ...DEFAULT_TIMES, evening: '20:00' };
    expect(dueTriggers(at('2026-07-08', '20:00'), NONE, times, new Set()).map((t) => t.type)).toEqual(['evening']);
    expect(dueTriggers(at('2026-07-08', '19:59'), NONE, times, new Set())).toEqual([]);
  });
});

describe('Stock Day date math', () => {
  it('knows the first Saturday of every month', () => {
    expect(isFirstSaturday('2026-08-01')).toBe(true);
    expect(isFirstSaturday('2026-08-08')).toBe(false);
    expect(isFirstSaturday('2026-07-04')).toBe(true);
  });

  it('Stock Day eve can land in the PREVIOUS month (Fri 31 Jul -> Sat 1 Aug)', () => {
    expect(isStockDayEve('2026-07-31')).toBe(true);
    expect(isStockDayEve('2026-08-07')).toBe(false); // ordinary Friday
    expect(isStockDayEve('2026-07-03')).toBe(true); // eve of Jul 4
  });
});

// ---------------------------------------------------------------------------
// Full fake week, end-to-end: Mon 27 Jul -> Sun 2 Aug 2026.
// This week deliberately contains a month boundary, a Stock Day eve whose
// Stock Day is in the NEXT month, a first Saturday (monthly email), and a
// Sunday digest. The cron ticks every 30 minutes, and every tick runs twice
// to prove sends are idempotent.
// ---------------------------------------------------------------------------

describe('one full fake week — every cron trigger, exact emails, no duplicates', () => {
  // What Ravi does during the week: (moment the habit got logged)
  const events: { at: string; habit: 'swim' | 'read' | 'plan'; date: string }[] = [
    { at: '2026-07-27 22:00', habit: 'read', date: '2026-07-27' }, // after the nudge
    { at: '2026-07-28 08:00', habit: 'read', date: '2026-07-28' },
    { at: '2026-07-28 20:00', habit: 'plan', date: '2026-07-28' },
    // Wed 29: nothing at all
    { at: '2026-07-30 21:30', habit: 'read', date: '2026-07-30' },
    { at: '2026-07-31 18:00', habit: 'read', date: '2026-07-31' },
    { at: '2026-07-31 20:30', habit: 'plan', date: '2026-07-31' },
    { at: '2026-08-01 11:40', habit: 'swim', date: '2026-08-01' }, // after the session
    // Sat 1 Aug evening: read+plan still open at 21:00
    { at: '2026-08-02 08:15', habit: 'swim', date: '2026-08-02' }, // early swim — before reminder!
    { at: '2026-08-02 19:00', habit: 'read', date: '2026-08-02' },
    { at: '2026-08-02 19:00', habit: 'plan', date: '2026-08-02' },
  ];

  function stateAt(date: string, time: string): TodayState {
    const cutoff = `${date} ${time}`;
    const doneToday = (habit: string) =>
      events.some((e) => e.habit === habit && e.date === date && e.at <= cutoff);
    return { swimDone: doneToday('swim'), readDone: doneToday('read'), planDone: doneToday('plan') };
  }

  it('fires exactly the right 8 emails, in order, with zero duplicates', () => {
    const days = ['2026-07-27', '2026-07-28', '2026-07-29', '2026-07-30', '2026-07-31', '2026-08-01', '2026-08-02'];
    const sent = new Set<string>();
    const fired: Trigger[] = [];

    for (const day of days) {
      for (let min = 0; min < 24 * 60; min += 30) {
        const hh = String(Math.floor(min / 60)).padStart(2, '0');
        const mm = String(min % 60).padStart(2, '0');
        const state = stateAt(day, `${hh}:${mm}`);
        // Run the tick twice — a double-fired cron must not double-send.
        for (let run = 0; run < 2; run++) {
          const due = dueTriggers(at(day, `${hh}:${mm}`), state, DEFAULT_TIMES, sent);
          for (const t of due) {
            sent.add(t.key); // claiming the key = sending the email
            fired.push(t);
          }
        }
      }
    }

    expect(fired.map((t) => t.key)).toEqual([
      'evening:2026-07-27', // Mon: planning never happened, reading came later
      'evening:2026-07-29', // Wed: blank day
      'evening:2026-07-30', // Thu: both open at 21:00 (reading ticked 21:30)
      'stockeve:2026-07-31', // Fri 18:00: tomorrow (1 Aug) is Stock Day
      'swim:2026-08-01', // Sat 08:30: swim not yet logged
      'monthly:2026-08', // Sat 09:00: first Saturday — re-score + close
      'evening:2026-08-01', // Sat 21:00: read+plan still open
      'digest:2026-08-02', // Sun 18:30: weekly digest
      // NOTE: no swim reminder on Sun 2 Aug — the 08:15 swim beat the 08:30 email.
      // NOTE: no evening nudges Tue/Fri/Sun — both habits were done by 21:00.
    ]);

    // No key fired twice.
    expect(new Set(fired.map((t) => t.key)).size).toBe(fired.length);
  });

  it('replaying the entire week against the sent-log sends nothing', () => {
    const sent = new Set([
      'evening:2026-07-27',
      'evening:2026-07-29',
      'evening:2026-07-30',
      'stockeve:2026-07-31',
      'swim:2026-08-01',
      'monthly:2026-08',
      'evening:2026-08-01',
      'digest:2026-08-02',
    ]);
    const days = ['2026-07-27', '2026-07-28', '2026-07-29', '2026-07-30', '2026-07-31', '2026-08-01', '2026-08-02'];
    for (const day of days) {
      for (let min = 0; min < 24 * 60; min += 30) {
        const hh = String(Math.floor(min / 60)).padStart(2, '0');
        const mm = String(min % 60).padStart(2, '0');
        const due = dueTriggers(at(day, `${hh}:${mm}`), stateAt(day, `${hh}:${mm}`), DEFAULT_TIMES, sent);
        expect(due).toEqual([]);
      }
    }
  });
});
