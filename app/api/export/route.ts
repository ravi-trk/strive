import { NextResponse } from 'next/server';
import { guard } from '@/lib/api-guard';
import { db, ensureSchema } from '@/lib/db';
import {
  getAllHabitLogs,
  getMilestones,
  getQuests,
  getScores,
  getSnapshots,
} from '@/lib/data';

// Full data export, in the same shape the import screen accepts — so a
// STRIVE backup can always be re-imported into a fresh STRIVE. Never locked in.
export async function GET() {
  const denied = guard();
  if (denied) return denied;
  await ensureSchema();

  const [scores, snapshots, quests, milestones, logs] = await Promise.all([
    getScores(),
    getSnapshots(),
    getQuests(),
    getMilestones(),
    getAllHabitLogs(),
  ]);

  const active = quests.filter((q) => q.status === 'active');
  const work = active.find((q) => q.kind === 'work');
  const life = active.find((q) => q.kind === 'life');

  const log: Record<string, Record<string, boolean>> = {};
  for (const [habit, entries] of Object.entries(logs)) {
    for (const [date, done] of Object.entries(entries)) {
      log[date] = log[date] || {};
      log[date][habit] = done;
    }
  }

  const miles: Record<string, boolean> = {};
  for (const m of milestones) miles[m.key] = m.done;

  const monthlyRows = await db().execute('SELECT month, item, done FROM monthly');
  const monthly: Record<string, Record<string, boolean>> = {};
  for (const row of monthlyRows.rows) {
    const m = String(row.month);
    monthly[m] = monthly[m] || {};
    monthly[m][String(row.item)] = Number(row.done) === 1;
  }

  const payload = {
    exportedAt: new Date().toISOString(),
    scores,
    snapshots,
    quests: {
      work: work ? { title: work.title, items: work.items.map((i) => i.text) } : null,
      life: life ? { title: life.title, items: life.items.map((i) => i.text) } : null,
    },
    questDone: {
      work: work ? work.items.map((i, idx) => (i.done ? idx : -1)).filter((i) => i >= 0) : [],
      life: life ? life.items.map((i, idx) => (i.done ? idx : -1)).filter((i) => i >= 0) : [],
    },
    archivedQuests: quests.filter((q) => q.status === 'archived'),
    log,
    miles,
    monthly,
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="strive-export.json"`,
    },
  });
}
