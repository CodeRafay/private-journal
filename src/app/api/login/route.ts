import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { serialize } from 'cookie';
import { signSession, SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, type Role } from '@/lib/session';

export async function POST(request: Request) {
  try {
    let body;
    try {
      body = await request.json();
    } catch (error) {
      console.error('JSON Parse Error:', error);
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }

    const { password } = body;

    if (typeof password !== 'string' || !password) {
      return NextResponse.json({ error: 'Password is required' }, { status: 400 });
    }

    const adminHash = process.env.ADMIN_PASSWORD_HASH;
    const viewerHash = process.env.VIEWER_PASSWORD_HASH;

    if (!adminHash || !viewerHash) {
      return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
    }

    let role: Role | null = null;

    try {
      if (await bcrypt.compare(password, adminHash)) {
        role = 'admin';
      } else {
        if (await bcrypt.compare(password, viewerHash)) {
          role = 'viewer';
        }
      }
    } catch (error) {
      console.error('Bcrypt Compare Error:', error);
      return NextResponse.json({ error: 'Password comparison failed' }, { status: 500 });
    }

    if (!role) {
      return NextResponse.json({ error: 'Invalid password' }, { status: 401 });
    }

    const cookie = serialize(SESSION_COOKIE, await signSession(role), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: SESSION_MAX_AGE_SECONDS,
      path: '/',
    });

    const response = NextResponse.json({ role });
    response.headers.set('Set-Cookie', cookie);
    return response;
  } catch (error) {
    console.error('Login Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}