import { NextRequest, NextResponse } from 'next/server';
import { guard } from '@/lib/api-guard';
import { setSetting } from '@/lib/data';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function POST(req: NextRequest) {
  const denied = guard();
  if (denied) return denied;

  const body = await req.json();
  if (body.action === 'times') {
    const t = body.times || {};
    for (const k of ['swim', 'evening', 'digest', 'stockEve', 'monthly']) {
      if (t[k] !== undefined && !TIME.test(t[k])) {
        return NextResponse.json({ error: `bad time for ${k}` }, { status: 400 });
      }
    }
    await setSetting('email_times', JSON.stringify(t));
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: 'bad request' }, { status: 400 });
}
