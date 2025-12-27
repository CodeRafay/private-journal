import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { Visibility } from '@/generated/prisma';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PUT(request: Request, { params }: RouteParams) {
  try {
    const role = request.headers.get('cookie')?.match(/session_role=([^;]+)/)?.[1];
    if (role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { id } = await params;
    const { title, content, visibility, categoryId, completed } = await request.json();

    if (!title || !content) {
      return NextResponse.json({ error: 'Title and content are required' }, { status: 400 });
    }

    const entryVisibility = visibility || 'PRIVATE';
    if (!['PRIVATE', 'SHARED'].includes(entryVisibility)) {
      return NextResponse.json({ error: 'Invalid visibility value' }, { status: 400 });
    }

    const entry = await prisma.entry.update({
      where: { id },
      data: {
        title,
        content,
        visibility: entryVisibility as Visibility,
        categoryId: categoryId || null,
        completed: Boolean(completed),
      },
      include: {
        category: {
          select: { id: true, name: true },
        },
      },
    });

    return NextResponse.json(entry);
  } catch (error) {
    console.error('Entry PUT Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: RouteParams) {
  try {
    const role = request.headers.get('cookie')?.match(/session_role=([^;]+)/)?.[1];
    if (role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { id } = await params;
    await prisma.entry.delete({
      where: { id },
    });

    return NextResponse.json({ message: 'Entry deleted' });
  } catch (error) {
    console.error('Entry DELETE Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}