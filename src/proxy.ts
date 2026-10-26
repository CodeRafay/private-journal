import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifySession, signSession, needsRefresh, sessionCookieOptions, SESSION_COOKIE } from '@/lib/session';

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Public routes: login page, login/logout API, health probe
  if (pathname === '/login' || pathname === '/api/login' || pathname === '/api/logout' || pathname === '/api/health') {
    return NextResponse.next();
  }

  const session = request.cookies.get(SESSION_COOKIE)?.value;
  const role = await verifySession(session);

  if (!role) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }

  // Restrict admin-only routes
  if (pathname.startsWith('/admin') && role !== 'admin') {
    const url = request.nextUrl.clone();
    url.pathname = '/unauthorized';
    return NextResponse.redirect(url);
  }

  const response = NextResponse.next();
  // session is set whenever role is; keep active sessions alive (sliding expiry).
  if (session && needsRefresh(session)) {
    response.cookies.set(SESSION_COOKIE, await signSession(role), sessionCookieOptions);
  }
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png).*)'],
};
