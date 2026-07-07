import { NextRequest, NextResponse } from 'next/server';
import { guard } from '@/lib/api-guard';
import { setMilestone, setMonthly } from '@/lib/data';
import { MONTHLY_ITEMS } from '@/lib/seed';

export async function POST(req: NextRequest) {
  const denied = guard();
  if (denied) return denied;

  const body = await req.json();

  if (body.type === 'milestone') {
    if (typeof body.key !== 'string' || typeof body.done !== 'boolean') {
      return NextResponse.json({ error: 'bad request' }, { status: 400 });
    }
    await setMilestone(body.key, body.done);
    return NextResponse.json({ ok: true });
  }

  if (body.type === 'monthly') {
    const valid = MONTHLY_ITEMS.some((i) => i.key === body.item);
    if (!valid || !/^\d{4}-\d{2}$/.test(body.month) || typeof body.done !== 'boolean') {
      return NextResponse.json({ error: 'bad request' }, { status: 400 });
    }
    await setMonthly(body.month, body.item, body.done);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: 'bad request' }, { status: 400 });
}
