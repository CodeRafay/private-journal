import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { serialize } from 'cookie';
import prisma from '@/lib/prisma';
import { signSession, SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, type Role } from '@/lib/session';

const MAX_FAILURES = 5;
const LOCK_MINUTES = 15;

function tooManyAttempts(lockedUntil: Date) {
  const retryAfter = Math.ceil((lockedUntil.getTime() - Date.now()) / 1000);
  return NextResponse.json(
    { error: `Too many attempts. Try again in ${Math.ceil(retryAfter / 60)} minutes.` },
    { status: 429, headers: { 'Retry-After': String(retryAfter) } }
  );
}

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

    // shortcut: per-IP limit only; a distributed brute force isn't stopped. Add a global limit if that ever matters.
    // Vercel overwrites x-forwarded-for with the real client IP; behind other proxies it can be spoofed.
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const attempt = await prisma.loginAttempt.findUnique({ where: { ip } });
    if (attempt?.lockedUntil && attempt.lockedUntil > new Date()) {
      return tooManyAttempts(attempt.lockedUntil);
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
      const failures = (attempt?.failures ?? 0) + 1;
      const lockedUntil = failures >= MAX_FAILURES ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null;
      // Counter resets when the lock starts, so the next window gets MAX_FAILURES tries again.
      const data = { failures: lockedUntil ? 0 : failures, lockedUntil };
      await prisma.loginAttempt.upsert({ where: { ip }, create: { ip, ...data }, update: data });
      if (lockedUntil) return tooManyAttempts(lockedUntil);
      return NextResponse.json({ error: 'Invalid password' }, { status: 401 });
    }

    await prisma.loginAttempt.deleteMany({ where: { ip } });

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