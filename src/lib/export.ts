import { displayTitle, type Entry } from './entry-display.ts';

type ExportEntry = Omit<Entry, 'createdAt' | 'updatedAt'> & { createdAt: Date | string };

// Dates in UTC so the same journal always exports the same file, wherever the server runs.
const fmt = (d: Date | string) => new Date(d).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';

/** Whole journal as Markdown: one section per category (Uncategorized last), entries oldest first. */
export function entriesToMarkdown(entries: ExportEntry[], exportedAt = new Date()): string {
  const groups = new Map<string, { heading: string; entries: ExportEntry[] }>();
  for (const e of entries) {
    const key = e.category?.name ?? '';
    const heading = e.category ? `${e.category.icon ? e.category.icon + ' ' : ''}${e.category.name}` : 'Uncategorized';
    if (!groups.has(key)) groups.set(key, { heading, entries: [] });
    groups.get(key)!.entries.push(e); // set on the line above
  }
  const sorted = [...groups.entries()].sort(([a], [b]) => (a === '' ? 1 : b === '' ? -1 : a.localeCompare(b)));

  const lines = ['# Raazdaan — journal export', '', `Exported ${fmt(exportedAt)} · ${entries.length} entries`, ''];
  for (const [, { heading, entries: list }] of sorted) {
    lines.push(`## ${heading}`, '');
    for (const e of [...list].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())) {
      const meta = [fmt(e.createdAt), e.visibility === 'SHARED' ? 'Shared' : 'Private', ...(e.completed ? ['Done'] : [])];
      lines.push(`### ${displayTitle(e)}`, '', `*${meta.join(' · ')}*`, '', e.content.trimEnd(), '', '---', '');
    }
  }
  return lines.join('\n');
}
