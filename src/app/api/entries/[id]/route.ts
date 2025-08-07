import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  try {
    const role = request.headers.get('cookie')?.match(/session_role=([^;]+)/)?.[1];
    if (role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { id } = params;
    const { title, content, visibility } = await request.json();

    if (!title || !content || !visibility) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (!['PRIVATE', 'SHARED'].includes(visibility)) {
      return NextResponse.json({ error: 'Invalid visibility value' }, { status: 400 });
    }

    const entry = await prisma.entry.update({
      where: { id },
      data: { title, content, visibility },
    });

    return NextResponse.json(entry);
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  try {
    const role = request.headers.get('cookie')?.match(/session_role=([^;]+)/)?.[1];
    if (role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { id } = params;
    await prisma.entry.delete({
      where: { id },
    });

    return NextResponse.json({ message: 'Entry deleted' });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}