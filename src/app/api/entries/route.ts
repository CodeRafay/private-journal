import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getRole } from '@/lib/session';
import { Prisma, Visibility } from '@/generated/prisma';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const categoryId = searchParams.get('category') || '';
    const role = await getRole(request);
    if (!role) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const whereClause: Prisma.EntryWhereInput = {
      AND: [
        search
          ? {
              OR: [
                { title: { contains: search, mode: 'insensitive' } },
                { content: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {},
        categoryId ? { categoryId } : {},
        role === 'admin' ? {} : { visibility: Visibility.SHARED },
      ],
    };

    const entries = await prisma.entry.findMany({
      where: whereClause,
      include: {
        category: {
          select: { id: true, name: true },
        },
      },
      take: 50,
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(entries);
  } catch (error) {
    console.error('Entries GET Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const role = await getRole(request);
    if (role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { title, content, visibility, categoryId } = await request.json();

    if (!title || !content) {
      return NextResponse.json({ error: 'Title and content are required' }, { status: 400 });
    }

    const entryVisibility = visibility || 'PRIVATE';
    if (!['PRIVATE', 'SHARED'].includes(entryVisibility)) {
      return NextResponse.json({ error: 'Invalid visibility value' }, { status: 400 });
    }

    const entry = await prisma.entry.create({
      data: {
        title,
        content,
        visibility: entryVisibility as Visibility,
        categoryId: categoryId || null,
      },
      include: {
        category: {
          select: { id: true, name: true },
        },
      },
    });

    return NextResponse.json(entry, { status: 201 });
  } catch (error) {
    console.error('Entries POST Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}