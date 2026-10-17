import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// Public liveness + DB latency probe (no data): shows whether the function runs near the database.
export async function GET() {
  const start = performance.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json(
      { ok: true, dbMs: Math.round(performance.now() - start) },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Health check failed:', error);
    return NextResponse.json({ ok: false }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
