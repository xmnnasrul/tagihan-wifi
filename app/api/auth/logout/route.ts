import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { COOKIE_NAME, verifyToken } from '@/lib/auth';
import { logError } from '@/lib/logger';
import { isSameOriginRequest } from '@/lib/same-origin';
import { revokeSessionToken } from '@/lib/session-revocation';

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Permintaan tidak diizinkan' }, { status: 403 });
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (token) {
    const payload = verifyToken(token) as ({ exp?: number } & Record<string, unknown>) | null;
    if (payload?.exp) {
      try {
        await revokeSessionToken(token, new Date(payload.exp * 1000));
      } catch (error) {
        logError('POST /api/auth/logout could not revoke the token:', error);
      }
    }
  }

  const response = NextResponse.json({ message: 'Logout berhasil' });
  response.cookies.delete(COOKIE_NAME);
  return response;
}
