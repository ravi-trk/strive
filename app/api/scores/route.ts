import { NextRequest, NextResponse } from 'next/server';
import { guard } from '@/lib/api-guard';
import { getScores, saveSnapshot, setScore } from '@/lib/data';
import { istNow } from '@/lib/dates';
import { AREAS } from '@/lib/seed';

export async function POST(req: NextRequest) {
  const denied = guard();
  if (denied) return denied;

  const body = await req.json();

  if (body.action === 'set') {
    const { area, score } = body;
    if (!AREAS.includes(area) || typeof score !== 'number' || score < 1 || score > 10) {
      return NextResponse.json({ error: 'bad request' }, { status: 400 });
    }
    await setScore(area, Math.round(score));
    return NextResponse.json({ ok: true });
  }

  if (body.action === 'snapshot') {
    const scores = await getScores();
    await saveSnapshot(istNow(Date.now()).date, scores);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: 'bad request' }, { status: 400 });
}
