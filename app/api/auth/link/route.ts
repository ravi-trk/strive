import { NextRequest, NextResponse } from 'next/server';
import { makeSessionCookie, SESSION_COOKIE, validLoginLink } from '@/lib/auth';

/** Auto-login from an email footer link. */
export async function GET(req: NextRequest) {
  const e = req.nextUrl.searchParams.get('e') || '';
  const s = req.nextUrl.searchParams.get('s') || '';
  if (!validLoginLink(e, s)) {
    return NextResponse.redirect(new URL('/login', req.url));
  }
  const res = NextResponse.redirect(new URL('/', req.url));
  res.cookies.set(SESSION_COOKIE, makeSessionCookie(), {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    maxAge: 30 * 86_400,
    path: '/',
  });
  return res;
}
