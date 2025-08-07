import { NextResponse } from 'next/server';
import { serialize } from 'cookie';

export async function POST() {
     try {
       const cookie = serialize('session_role', '', {
         httpOnly: true,
         secure: process.env.NODE_ENV === 'production',
         sameSite: 'strict',
         maxAge: -1, // Expire immediately
         path: '/',
       });

       const response = NextResponse.json({ message: 'Logged out successfully' });
       response.headers.set('Set-Cookie', cookie);
       return response;
     } catch (error) {
       console.error('Logout Error:', error);
       return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
     }
}