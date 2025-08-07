import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { serialize } from 'cookie';
// Remove this line: import 'dotenv/config';

export async function POST(request: Request) {
  try {
    let body;
    try {
      body = await request.json();
      console.log('Request Body:', body);
    } catch (error) {
      console.error('JSON Parse Error:', error);
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }

    const { password } = body;

    if (!password) {
      return NextResponse.json({ error: 'Password is required' }, { status: 400 });
    }

        // DEBUG: Log all environment variables starting with ADMIN or VIEWER
    console.log('All env vars:', Object.keys(process.env).filter(key => key.includes('ADMIN') || key.includes('VIEWER')));
    console.log('ADMIN_PASSWORD_HASH value:', process.env.ADMIN_PASSWORD_HASH);
    console.log('VIEWER_PASSWORD_HASH value:', process.env.VIEWER_PASSWORD_HASH);
    console.log('ADMIN_PASSWORD_HASH type:', typeof process.env.ADMIN_PASSWORD_HASH);
    console.log('VIEWER_PASSWORD_HASH type:', typeof process.env.VIEWER_PASSWORD_HASH);
    
    const adminHash = process.env.ADMIN_PASSWORD_HASH;
    const viewerHash = process.env.VIEWER_PASSWORD_HASH;

    console.log('Admin Hash:', adminHash ? 'Present' : 'Missing');
    console.log('Viewer Hash:', viewerHash ? 'Present' : 'Missing');
    console.log('NODE_ENV:', process.env.NODE_ENV);

    if (!adminHash || !viewerHash) {
      return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
    }

    let role: string | null = null;

    try {
      console.log('Comparing admin password...');
      if (await bcrypt.compare(password, adminHash)) {
        role = 'admin';
      } else {
        console.log('Comparing viewer password...');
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

    const cookie = serialize('session_role', role, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 24, // 1 day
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