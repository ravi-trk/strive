import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SESSION_COOKIE, validSession } from './auth';

/** Server-component gate: anyone without a valid session sees only /login. */
export function requireAuth(): void {
  const c = cookies().get(SESSION_COOKIE)?.value;
  if (!validSession(c)) redirect('/login');
}

export function isAuthed(): boolean {
  return validSession(cookies().get(SESSION_COOKIE)?.value);
}
