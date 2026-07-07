import { NextRequest, NextResponse } from 'next/server';
import { checkCronSecret } from '@/lib/auth';
import { dueTriggers } from '@/lib/cron';
import {
  claimEmailKey,
  getAllHabitLogs,
  getEmailTimes,
  getMonthly,
  getQuests,
  questProgress,
} from '@/lib/data';
import { addDays, dow, istNow, monthKey, weekMonday } from '@/lib/dates';
import { composeEmail, type DigestData } from '@/lib/emails';
import { sendEmail } from '@/lib/send';
import { HABITS, MONTHLY_ITEMS } from '@/lib/seed';
import { dailyStreak, swimStreak, weekMisses } from '@/lib/streaks';

export const dynamic = 'force-dynamic';

// The scheduler (GitHub Actions) hits this every so often. The endpoint
// itself decides what's due; hitting it twice, late, or not exactly on time
// is always safe — each email key is claimed atomically before sending.
export async function GET(req: NextRequest) {
  if (!checkCronSecret(req.headers.get('authorization'))) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const now = istNow(Date.now());
  const logs = await getAllHabitLogs();
  const times = await getEmailTimes();

  const state = {
    swimDone: logs.swim[now.date] === true,
    readDone: logs.read[now.date] === true,
    planDone: logs.plan[now.date] === true,
  };

  // dueTriggers gets an empty sent-set here; the real duplicate guard is the
  // atomic claimEmailKey insert below (safe even across concurrent ticks).
  const due = dueTriggers(now, state, times, new Set());

  const sent: string[] = [];
  const skipped: string[] = [];

  for (const trigger of due) {
    if (!(await claimEmailKey(trigger.key))) {
      skipped.push(trigger.key);
      continue;
    }

    const base = process.env.APP_URL || `https://${req.headers.get('host')}`;
    let digest: DigestData | undefined;
    let monthly: { monthlyChecklist: { label: string; done: boolean }[] } | undefined;

    if (trigger.type === 'digest') {
      const monday = weekMonday(now.date);
      const weekDates = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
      const grid: DigestData['grid'] = {};
      for (const h of HABITS) {
        grid[h.key] = {};
        for (const d of weekDates) {
          const wd = dow(d);
          const applicable = h.key !== 'swim' || wd === 6 || wd === 0;
          const past = d <= now.date;
          grid[h.key][d] = applicable && past ? logs[h.key][d] === true : null;
        }
      }
      const flags: string[] = [];
      for (const h of HABITS) {
        const misses = weekMisses(logs[h.key], h.key, now.date);
        if (misses >= 2) flags.push(`${h.label}: missed ${misses}× this week — that's a signal, not a verdict.`);
      }
      const quests = (await getQuests('active')).map((q) => ({
        kind: q.kind,
        title: q.title,
        pct: questProgress(q),
      }));
      digest = {
        weekDates,
        grid,
        streaks: {
          swim: swimStreak(logs.swim, now.date),
          read: dailyStreak(logs.read, now.date),
          plan: dailyStreak(logs.plan, now.date),
        },
        questProgress: quests,
        flags,
      };
    }

    if (trigger.type === 'monthly') {
      const items = await getMonthly(monthKey(trigger.date));
      monthly = {
        monthlyChecklist: MONTHLY_ITEMS.map((i) => ({ label: i.label, done: items[i.key] === true })),
      };
    }

    const content = composeEmail(trigger, { base, nowMs: Date.now(), state, digest, monthly });
    try {
      await sendEmail(content);
      sent.push(trigger.key);
    } catch (err) {
      // Claimed but failed to send: release nothing (keys are cheap), report loudly.
      return NextResponse.json(
        { error: `send failed for ${trigger.key}: ${err instanceof Error ? err.message : String(err)}`, sent },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({ now: now.date, minutes: now.minutes, sent, skipped });
}
