import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { SESSION_COOKIE, validSession } from './auth';

/** Returns a 401 response if the request has no valid session, else null. */
export function guard(): NextResponse | null {
  const c = cookies().get(SESSION_COOKIE)?.value;
  if (!validSession(c)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  return null;
}
