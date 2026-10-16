import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getRole } from '@/lib/session';
import { Prisma, Visibility } from '@/generated/prisma';

const PAGE_SIZE = 20;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const categoryId = searchParams.get('category') || '';
    const cursor = searchParams.get('cursor') || '';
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

    // One extra row tells us whether another page exists.
    const [rows, total] = await Promise.all([
      prisma.entry.findMany({
        where: whereClause,
        include: {
          category: {
            select: { id: true, name: true },
          },
        },
        take: PAGE_SIZE + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        // id breaks ties so the cursor order is stable
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      }),
      prisma.entry.count({ where: whereClause }),
    ]);

    const entries = rows.slice(0, PAGE_SIZE);
    const nextCursor = rows.length > PAGE_SIZE ? entries[entries.length - 1].id : null;

    return NextResponse.json({ entries, nextCursor, total });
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