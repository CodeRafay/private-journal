import prisma from '@/lib/prisma';

// Category fields every entry response carries, so cards can apply the category's display rules and locks.
export const entryCategorySelect = {
  id: true,
  name: true,
  icon: true,
  titleStyle: true,
  showDate: true,
  allowEdit: true,
  allowDelete: true,
  shared: true,
} as const;

/** Next auto-number in a category: highest existing number + 1 (gaps from deleted entries aren't refilled). */
// shortcut: two simultaneous creates could get the same number; fine for a single-writer journal, use a sequence if that changes.
export async function nextEntryNumber(categoryId: string): Promise<number> {
  const { _max } = await prisma.entry.aggregate({ where: { categoryId }, _max: { number: true } });
  return (_max.number ?? 0) + 1;
}
