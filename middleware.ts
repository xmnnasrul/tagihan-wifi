import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose/jwt/verify';
import { COOKIE_NAME } from './lib/auth-constants';
import { isMobileRequestHeaders } from './lib/mobile';
import { createSecurityHeaders } from './lib/security-headers';

const publicPaths = new Set(['/login', '/api/auth/login', '/api/auth/logout', '/api/seed']);

// On mobile the four tabs render from one carousel page so the panes stay mounted while swiping.
// Desktop keeps the separate routes.
const TAB_PATHS = new Set(['/dashboard', '/customers/all', '/collector', '/arrears']);

async function hasValidSession(token?: string): Promise<boolean> {
  if (!token) return false;

  const secret = process.env.JWT_SECRET;
  if (!secret) return false;

  try {
    await jwtVerify(token, new TextEncoder().encode(secret), { algorithms: ['HS256'] });
    return true;
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const nonce = btoa(crypto.randomUUID());
  // HSTS and HTTPS upgrades only make sense on a real https deployment, not localhost.
  const isLocalhost = ['localhost', '127.0.0.1'].includes(request.nextUrl.hostname);
  const isProduction = process.env.NODE_ENV === 'production' && !isLocalhost;
  const securityHeaders = createSecurityHeaders(nonce, isProduction);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('Content-Security-Policy', securityHeaders['Content-Security-Policy']);
  requestHeaders.set('x-nonce', nonce);

  const token = request.cookies.get(COOKIE_NAME)?.value;
  const isPublicPath = publicPaths.has(pathname);
  const isApiPath = pathname === '/api' || pathname.startsWith('/api/');
  const isAuthenticated = isPublicPath || await hasValidSession(token);

  let response: NextResponse;
  if (!isAuthenticated) {
    response = isApiPath
      ? NextResponse.json({ error: 'Autentikasi diperlukan' }, { status: 401 })
      : NextResponse.redirect(new URL('/login', request.url));
  } else if (TAB_PATHS.has(pathname) && isMobileRequestHeaders(request.headers)) {
    // Keep the tab URL in the address bar while rendering the shared carousel page.
    const url = request.nextUrl.clone();
    url.pathname = '/tabs';
    response = NextResponse.rewrite(url, { request: { headers: requestHeaders } });
  } else if (pathname === '/tabs') {
    response = NextResponse.redirect(new URL('/dashboard', request.url));
  } else {
    response = NextResponse.next({ request: { headers: requestHeaders } });
  }

  if (!isAuthenticated && token) response.cookies.delete(COOKIE_NAME);

  Object.entries(securityHeaders).forEach(([name, value]) => response.headers.set(name, value));

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|icon.svg|manifest.webmanifest).*)'],
};
