import { NextRequest, NextResponse } from 'next/server';
import { checkPin, makeSessionCookie, SESSION_COOKIE } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const { pin } = await req.json().catch(() => ({ pin: '' }));
  // Small fixed delay: makes guessing PINs over the network tedious.
  await new Promise((r) => setTimeout(r, 400));
  if (typeof pin !== 'string' || !checkPin(pin)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, makeSessionCookie(), {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    maxAge: 30 * 86_400,
    path: '/',
  });
  return res;
}
