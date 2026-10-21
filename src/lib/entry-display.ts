import type { TitleStyle } from './validate';

// Shapes returned by /api/entries (see entryCategorySelect in lib/entries.ts).
export interface EntryCategory {
  id: string;
  name: string;
  icon?: string | null;
  titleStyle: TitleStyle;
  showDate: boolean;
  allowEdit: boolean;
  allowDelete: boolean;
  shared: boolean;
}

export interface Entry {
  id: string;
  title: string;
  content: string;
  visibility: 'PRIVATE' | 'SHARED';
  completed: boolean;
  number: number | null;
  createdAt: string;
  updatedAt: string;
  category?: EntryCategory | null;
}

/** Title as the entry's category says to show it: "Entry #3", "#3 · Title" or just the title. */
export function displayTitle({ title, number, category }: Pick<Entry, 'title' | 'number' | 'category'>): string {
  const style = category?.titleStyle;
  // Entries created before the category was numbered have no number: fall back to the title.
  if (number == null || !style || style === 'CUSTOM_TITLE') return title || 'Untitled';
  if (style === 'AUTO_NUMBER' || !title) return `Entry #${number}`;
  return `#${number} · ${title}`;
}
