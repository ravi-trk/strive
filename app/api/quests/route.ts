import { NextRequest, NextResponse } from 'next/server';
import { guard } from '@/lib/api-guard';
import { audit, createQuest, updateQuest } from '@/lib/data';

export async function POST(req: NextRequest) {
  const denied = guard();
  if (denied) return denied;

  const body = await req.json();

  if (body.action === 'update') {
    const { id, title, items } = body;
    if (typeof id !== 'number') return NextResponse.json({ error: 'bad request' }, { status: 400 });
    if (items && !Array.isArray(items)) return NextResponse.json({ error: 'bad request' }, { status: 400 });
    await updateQuest(id, { title, items });
    return NextResponse.json({ ok: true });
  }

  if (body.action === 'archive') {
    const { id, score } = body;
    if (typeof id !== 'number') return NextResponse.json({ error: 'bad request' }, { status: 400 });
    await updateQuest(id, { status: 'archived', score: typeof score === 'number' ? score : null });
    await audit('quest-archived', `quest ${id} archived with score ${score ?? '—'}`);
    return NextResponse.json({ ok: true });
  }

  if (body.action === 'create') {
    const { quarter, kind, title } = body;
    if (!quarter || !['work', 'life'].includes(kind) || !title) {
      return NextResponse.json({ error: 'bad request' }, { status: 400 });
    }
    await createQuest(quarter, kind, title);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: 'bad request' }, { status: 400 });
}
