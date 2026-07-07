import { NextRequest, NextResponse } from 'next/server';
import { guard } from '@/lib/api-guard';
import { audit, setHabit } from '@/lib/data';
import { istNow } from '@/lib/dates';

export async function POST(req: NextRequest) {
  const denied = guard();
  if (denied) return denied;

  const { date, habit, done } = await req.json();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !['swim', 'read', 'plan'].includes(habit) || typeof done !== 'boolean') {
    return NextResponse.json({ error: 'bad request' }, { status: 400 });
  }
  const today = istNow(Date.now()).date;
  await setHabit(date, habit, done, 'app');
  // Editing history is allowed — but it leaves a note.
  if (date !== today) {
    await audit('habit-backfill', `${habit} on ${date} set to ${done} (edited on ${today})`);
  }
  return NextResponse.json({ ok: true });
}
