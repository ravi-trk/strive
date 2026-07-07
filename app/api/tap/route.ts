import { NextRequest, NextResponse } from 'next/server';
import { validTap } from '@/lib/auth';
import { setHabit } from '@/lib/data';
import { HABITS } from '@/lib/seed';

// One-tap magic link from emails: logs a habit done with no login.
// The signature covers habit+date, so a link can only ever do that one thing.
export async function GET(req: NextRequest) {
  const h = req.nextUrl.searchParams.get('h') || '';
  const d = req.nextUrl.searchParams.get('d') || '';
  const s = req.nextUrl.searchParams.get('s') || '';

  if (!validTap(h, d, s)) {
    return new NextResponse('Not found', { status: 404 });
  }

  await setHabit(d, h, true, 'email-tap');
  const label = HABITS.find((x) => x.key === h)?.label || h;

  const html = `<!doctype html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Logged</title></head>
<body style="margin:0;background:#0f1117;color:#e8eaf2;font-family:-apple-system,'Segoe UI',Roboto,sans-serif;
display:flex;align-items:center;justify-content:center;min-height:100dvh;text-align:center;">
<div style="padding:32px;">
<div style="font-size:64px;">✓</div>
<h1 style="font-size:22px;margin:12px 0 6px;">${label} logged for ${d}</h1>
<p style="color:#8b8fa3;margin:0 0 24px;">Done. Nothing else to do.</p>
<a href="/" style="color:#6d5ef2;font-size:17px;">Open STRIVE →</a>
</div></body></html>`;
  return new NextResponse(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
