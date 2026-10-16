import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getRole } from '@/lib/session';
import { entryCategorySelect } from '@/lib/entries';
import { entriesToMarkdown } from '@/lib/export';

// Admin-only download of the whole journal as Markdown (doubles as a backup).
export async function GET(request: Request) {
  try {
    if ((await getRole(request)) !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    // shortcut: loads every entry into memory; fine for a personal journal, stream it if it ever holds tens of thousands.
    const entries = await prisma.entry.findMany({
      include: { category: { select: entryCategorySelect } },
      orderBy: { createdAt: 'asc' },
    });

    const date = new Date().toISOString().slice(0, 10);
    return new NextResponse(entriesToMarkdown(entries), {
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Content-Disposition': `attachment; filename="raazdaan-export-${date}.md"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('Export Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
