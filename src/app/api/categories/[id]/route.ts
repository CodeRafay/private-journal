import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getRole } from '@/lib/session';
import { parseCategoryInput } from '@/lib/validate';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PUT(request: Request, { params }: RouteParams) {
  try {
    const role = await getRole(request);
    if (role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { id } = await params;
    const parsed = parseCategoryInput(await request.json().catch(() => null));
    if (!parsed.data) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }
    const { data } = parsed;

    const existingCategory = await prisma.category.findUnique({
      where: { name: data.name },
    });

    if (existingCategory && existingCategory.id !== id) {
      return NextResponse.json({ error: 'Category name already exists' }, { status: 409 });
    }

    const current = await prisma.category.findUnique({ where: { id }, select: { shared: true } });
    if (!current) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 });
    }

    // Flipping "shared" sets every entry in the category; entries can be toggled individually afterwards.
    // Only on a real change, since the settings form resends the flag on every save.
    const flip = data.shared !== undefined && data.shared !== current.shared;
    const [category] = await prisma.$transaction([
      prisma.category.update({ where: { id }, data }),
      ...(flip
        ? [prisma.entry.updateMany({ where: { categoryId: id }, data: { visibility: data.shared ? 'SHARED' : 'PRIVATE' } })]
        : []),
    ]);

    return NextResponse.json(category);
  } catch (error) {
    console.error('Category PUT Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: RouteParams) {
  try {
    const role = await getRole(request);
    if (role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { id } = await params;

    // Set categoryId to null for all entries in this category
    await prisma.entry.updateMany({
      where: { categoryId: id },
      data: { categoryId: null },
    });

    await prisma.category.delete({
      where: { id },
    });

    return NextResponse.json({ message: 'Category deleted' });
  } catch (error) {
    console.error('Category DELETE Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
