import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getRole } from '@/lib/session';
import { parseCategoryInput } from '@/lib/validate';

export async function GET(request: Request) {
  try {
    const role = await getRole(request);
    if (!role) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const categories = await prisma.category.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: {
          // Viewers must not learn how many private entries a category holds.
          select: { entries: role === 'admin' ? true : { where: { visibility: 'SHARED' } } },
        },
      },
    });

    // Viewers see every category name, but a description can say more, so only categories they can read entries in keep it.
    return NextResponse.json(categories.map((c) => (role === 'admin' || c._count.entries > 0 ? c : { ...c, description: null })));
  } catch (error) {
    console.error('Categories GET Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const role = await getRole(request);
    if (role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const parsed = parseCategoryInput(await request.json().catch(() => null));
    if (!parsed.data) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }
    const { data } = parsed;

    const existingCategory = await prisma.category.findUnique({
      where: { name: data.name },
    });

    if (existingCategory) {
      return NextResponse.json({ error: 'Category already exists' }, { status: 409 });
    }

    const category = await prisma.category.create({ data });

    return NextResponse.json(category, { status: 201 });
  } catch (error) {
    console.error('Categories POST Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
