import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getRole } from '@/lib/session';
import { parseEntryInput } from '@/lib/validate';
import { entryCategorySelect, nextEntryNumber } from '@/lib/entries';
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
        include: { category: { select: entryCategorySelect } },
        take: PAGE_SIZE + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        // id breaks ties so the cursor order is stable
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      }),
      // Only the first page needs the total; "Load more" requests reuse the one the client already has.
      cursor ? undefined : prisma.entry.count({ where: whereClause }),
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

    const parsed = parseEntryInput(await request.json().catch(() => null), { partial: false });
    if (!parsed.data) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }
    const { title = '', content, visibility, categoryId = null, createdAt } = parsed.data;

    const category = categoryId ? await prisma.category.findUnique({ where: { id: categoryId } }) : null;
    if (categoryId && !category) {
      return NextResponse.json({ error: 'Category not found' }, { status: 400 });
    }
    if (!title && category?.titleStyle !== 'AUTO_NUMBER') {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    const entry = await prisma.entry.create({
      data: {
        title,
        content: content!, // required when partial is false
        // New entries in a shared category start shared unless the client chose otherwise.
        visibility: visibility ?? (category?.shared ? 'SHARED' : 'PRIVATE'),
        categoryId,
        createdAt,
        number: category && category.titleStyle !== 'CUSTOM_TITLE' ? await nextEntryNumber(category.id) : null,
      },
      include: { category: { select: entryCategorySelect } },
    });

    return NextResponse.json(entry, { status: 201 });
  } catch (error) {
    console.error('Entries POST Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}