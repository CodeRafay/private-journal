import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getRole } from '@/lib/session';
import { parseEntryInput } from '@/lib/validate';
import { entryCategorySelect, nextEntryNumber } from '@/lib/entries';

interface RouteParams {
  params: Promise<{ id: string }>;
}

// Partial update: only fields present in the body change. Toggling completed/visibility is always
// allowed; changing title, content, category or date is blocked when the entry's category is locked.
export async function PUT(request: Request, { params }: RouteParams) {
  try {
    const role = await getRole(request);
    if (role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { id } = await params;
    const parsed = parseEntryInput(await request.json().catch(() => null), { partial: true });
    if (!parsed.data) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }
    const data = parsed.data;

    const existing = await prisma.entry.findUnique({ where: { id }, include: { category: true } });
    if (!existing) {
      return NextResponse.json({ error: 'Entry not found' }, { status: 404 });
    }

    const changesTitle = data.title !== undefined && data.title !== existing.title;
    const changesContent = data.content !== undefined && data.content !== existing.content;
    const changesCategory = data.categoryId !== undefined && data.categoryId !== existing.categoryId;
    const changesDate = data.createdAt !== undefined && data.createdAt.getTime() !== existing.createdAt.getTime();
    if ((changesTitle || changesContent || changesCategory || changesDate) && existing.category?.allowEdit === false) {
      return NextResponse.json({ error: 'Entries in this category are locked' }, { status: 403 });
    }

    let category = existing.category;
    let number = existing.number;
    if (changesCategory) {
      category = data.categoryId ? await prisma.category.findUnique({ where: { id: data.categoryId } }) : null;
      if (data.categoryId && !category) {
        return NextResponse.json({ error: 'Category not found' }, { status: 400 });
      }
      number = category && category.titleStyle !== 'CUSTOM_TITLE' ? await nextEntryNumber(category.id) : null;
    }

    const title = data.title ?? existing.title;
    if (!title && category?.titleStyle !== 'AUTO_NUMBER') {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    const entry = await prisma.entry.update({
      where: { id },
      data: { ...data, number },
      include: { category: { select: entryCategorySelect } },
    });

    return NextResponse.json(entry);
  } catch (error) {
    console.error('Entry PUT Error:', error);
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
    const existing = await prisma.entry.findUnique({ where: { id }, include: { category: true } });
    if (!existing) {
      return NextResponse.json({ error: 'Entry not found' }, { status: 404 });
    }
    if (existing.category?.allowDelete === false) {
      return NextResponse.json({ error: 'Entries in this category cannot be deleted' }, { status: 403 });
    }

    await prisma.entry.delete({ where: { id } });

    return NextResponse.json({ message: 'Entry deleted' });
  } catch (error) {
    console.error('Entry DELETE Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
