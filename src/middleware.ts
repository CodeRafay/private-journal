import { NextResponse } from 'next/server';
   import type { NextRequest } from 'next/server';

   export function middleware(request: NextRequest) {
     const sessionRole = request.cookies.get('session_role')?.value;
     const { pathname } = request.nextUrl;

     // Allow public routes (e.g., login page, API login)
     if (pathname === '/login' || pathname.startsWith('/api/login') || pathname === '/api/logout') {
       return NextResponse.next();
     }

     // Redirect to login if no session
     if (!sessionRole) {
       const url = request.nextUrl.clone();
       url.pathname = '/login';
       return NextResponse.redirect(url);
     }

     // Restrict admin-only routes
     if (pathname.startsWith('/admin') && sessionRole !== 'admin') {
       const url = request.nextUrl.clone();
       url.pathname = '/unauthorized';
       return NextResponse.redirect(url);
     }

     // Allow viewer access to view-only routes
     if (pathname.startsWith('/viewer') && !['admin', 'viewer'].includes(sessionRole)) {
       const url = request.nextUrl.clone();
       url.pathname = '/unauthorized';
       return NextResponse.redirect(url);
     }

     return NextResponse.next();
   }

   export const config = {
     matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
   };