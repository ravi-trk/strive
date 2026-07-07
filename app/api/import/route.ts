import { NextRequest, NextResponse } from 'next/server';
import { guard } from '@/lib/api-guard';
import { db, ensureSchema } from '@/lib/db';
import { audit, getQuests, saveSnapshot, setHabit, setMilestone, setMonthly, setScore, updateQuest } from '@/lib/data';
import { AREAS } from '@/lib/seed';

// Accepts the JSON backup from Ravi's previous tracker:
// { scores:{Mission:4,...}, snapshots:[{date,scores}], quests:{work:{title,items[]},life:{...}},
//   questDone:{work:[0,2],life:[]}, log:{"2026-07-11":{swim:true,...}}, miles:{cc:true}, monthly:{"2026-07":{sip:true}} }
export async function POST(req: NextRequest) {
  const denied = guard();
  if (denied) return denied;
  await ensureSchema();

  let data: Record<string, unknown>;
  try {
    data = await req.json();
  } catch {
    return NextResponse.json({ error: 'That file is not valid JSON.' }, { status: 400 });
  }

  const report: string[] = [];

  // Scores
  if (data.scores && typeof data.scores === 'object') {
    let n = 0;
    for (const [area, score] of Object.entries(data.scores as Record<string, unknown>)) {
      if ((AREAS as readonly string[]).includes(area) && typeof score === 'number') {
        await setScore(area, Math.max(1, Math.min(10, Math.round(score))));
        n++;
      }
    }
    report.push(`${n} area scores`);
  }

  // Snapshots
  if (Array.isArray(data.snapshots)) {
    let n = 0;
    for (const s of data.snapshots as { date?: string; scores?: Record<string, number> }[]) {
      if (s && typeof s.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.date) && s.scores) {
        await saveSnapshot(s.date, s.scores);
        n++;
      }
    }
    report.push(`${n} snapshots`);
  }

  // Quests: replace title/items of the ACTIVE work & life quests.
  const quests = data.quests as Record<string, { title?: string; items?: string[] }> | undefined;
  const questDone = (data.questDone || {}) as Record<string, number[]>;
  if (quests) {
    const active = await getQuests('active');
    for (const kind of ['work', 'life'] as const) {
      const incoming = quests[kind];
      const target = active.find((q) => q.kind === kind);
      if (incoming && target && Array.isArray(incoming.items)) {
        const doneIdx = new Set(Array.isArray(questDone[kind]) ? questDone[kind] : []);
        await updateQuest(target.id, {
          title: incoming.title || target.title,
          items: incoming.items.map((text, i) => ({ text: String(text), done: doneIdx.has(i) })),
        });
        report.push(`${kind} quest (${incoming.items.length} items)`);
      }
    }
  }

  // Habit log
  if (data.log && typeof data.log === 'object') {
    let n = 0;
    for (const [date, habits] of Object.entries(data.log as Record<string, Record<string, unknown>>)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || typeof habits !== 'object') continue;
      for (const habit of ['swim', 'read', 'plan']) {
        if (typeof habits[habit] === 'boolean') {
          await setHabit(date, habit, habits[habit] as boolean, 'import');
          n++;
        }
      }
    }
    report.push(`${n} habit entries`);
  }

  // Milestones
  if (data.miles && typeof data.miles === 'object') {
    for (const [key, done] of Object.entries(data.miles as Record<string, unknown>)) {
      if (typeof done === 'boolean') await setMilestone(key, done);
    }
    report.push('milestones');
  }

  // Monthly checklists
  if (data.monthly && typeof data.monthly === 'object') {
    for (const [month, items] of Object.entries(data.monthly as Record<string, Record<string, unknown>>)) {
      if (!/^\d{4}-\d{2}$/.test(month) || typeof items !== 'object') continue;
      for (const [item, done] of Object.entries(items)) {
        if (typeof done === 'boolean') await setMonthly(month, item, done);
      }
    }
    report.push('monthly checklists');
  }

  await audit('import', `Imported: ${report.join(', ') || 'nothing recognized'}`);
  return NextResponse.json({ ok: true, imported: report });
}
