import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const role = request.headers.get('cookie')?.match(/session_role=([^;]+)/)?.[1];

    const whereClause = {
      OR: [
        { title: { contains: search, mode: 'insensitive' } },
        { content: { contains: search, mode: 'insensitive' } },
      ],
      ...(role === 'viewer' ? { visibility: 'SHARED' } : {}),
    };

    const entries = await prisma.entry.findMany({
      where: whereClause,
      take: 50,
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(entries);
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const role = request.headers.get('cookie')?.match(/session_role=([^;]+)/)?.[1];
    if (role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { title, content, visibility } = await request.json();

    if (!title || !content || !visibility) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (!['PRIVATE', 'SHARED'].includes(visibility)) {
      return NextResponse.json({ error: 'Invalid visibility value' }, { status: 400 });
    }

    const entry = await prisma.entry.create({
      data: {
        title,
        content,
        visibility,
      },
    });

    return NextResponse.json(entry, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}