// Input validation for route handlers. Pure functions (no Prisma import) so node:test can run them directly.

export const TITLE_STYLES = ['CUSTOM_TITLE', 'AUTO_NUMBER', 'CUSTOM_AND_AUTO'] as const;
export type TitleStyle = (typeof TITLE_STYLES)[number];

export type CategoryInput = {
  name: string;
  icon?: string | null;
  description?: string | null;
  titleStyle?: TitleStyle;
  showDate?: boolean;
  allowEdit?: boolean;
  allowDelete?: boolean;
  shared?: boolean;
};

type Result<T> = { data: T; error?: undefined } | { data?: undefined; error: string };

const MAX_ICON_LENGTH = 16; // a few emoji, incl. multi-codepoint ones
const MAX_DESCRIPTION_LENGTH = 280;

export type EntryInput = {
  title?: string;
  content?: string;
  visibility?: 'PRIVATE' | 'SHARED';
  completed?: boolean;
  categoryId?: string | null;
  createdAt?: Date;
};

// Allows for a client clock that runs a little ahead of the server.
const FUTURE_TOLERANCE_MS = 5 * 60 * 1000;

/**
 * Validates an entry body. With `partial` (PUT) every field is optional; otherwise content is required.
 * Whether a title is required depends on the category, so the route checks that.
 */
export function parseEntryInput(body: unknown, { partial }: { partial: boolean }): Result<EntryInput> {
  if (!body || typeof body !== 'object') return { error: 'Invalid JSON payload' };
  const b = body as Record<string, unknown>;
  const data: EntryInput = {};

  if (b.title !== undefined) {
    if (typeof b.title !== 'string') return { error: 'Invalid title' };
    data.title = b.title.trim();
  }
  if (b.content !== undefined || !partial) {
    if (typeof b.content !== 'string' || !b.content.trim()) return { error: 'Content is required' };
    data.content = b.content;
  }
  if (b.visibility !== undefined) {
    if (b.visibility !== 'PRIVATE' && b.visibility !== 'SHARED') return { error: 'Invalid visibility value' };
    data.visibility = b.visibility;
  }
  if (b.completed !== undefined) {
    if (typeof b.completed !== 'boolean') return { error: 'completed must be true or false' };
    data.completed = b.completed;
  }
  if (b.categoryId !== undefined) {
    if (b.categoryId !== null && typeof b.categoryId !== 'string') return { error: 'Invalid category' };
    data.categoryId = b.categoryId || null;
  }
  if (b.createdAt !== undefined) {
    const date = typeof b.createdAt === 'string' ? new Date(b.createdAt) : null;
    if (!date || Number.isNaN(date.getTime())) return { error: 'Invalid date' };
    if (date.getTime() > Date.now() + FUTURE_TOLERANCE_MS) return { error: 'Date cannot be in the future' };
    data.createdAt = date;
  }
  return { data };
}

/** Validates a category create/update body. Only fields present in the body are returned (besides name). */
export function parseCategoryInput(body: unknown): Result<CategoryInput> {
  if (!body || typeof body !== 'object') return { error: 'Invalid JSON payload' };
  const b = body as Record<string, unknown>;

  if (typeof b.name !== 'string' || !b.name.trim()) return { error: 'Category name is required' };
  const data: CategoryInput = { name: b.name.trim() };

  if (b.icon !== undefined) {
    if (b.icon !== null && typeof b.icon !== 'string') return { error: 'Invalid icon' };
    const icon = typeof b.icon === 'string' ? b.icon.trim() : '';
    if (icon.length > MAX_ICON_LENGTH) return { error: 'Icon is too long' };
    data.icon = icon || null;
  }
  if (b.description !== undefined) {
    if (b.description !== null && typeof b.description !== 'string') return { error: 'Invalid description' };
    const description = typeof b.description === 'string' ? b.description.trim() : '';
    if (description.length > MAX_DESCRIPTION_LENGTH) return { error: 'Description is too long' };
    data.description = description || null;
  }
  if (b.titleStyle !== undefined) {
    if (!TITLE_STYLES.includes(b.titleStyle as TitleStyle)) return { error: 'Invalid title style' };
    data.titleStyle = b.titleStyle as TitleStyle;
  }
  for (const key of ['showDate', 'allowEdit', 'allowDelete', 'shared'] as const) {
    if (b[key] === undefined) continue;
    if (typeof b[key] !== 'boolean') return { error: `${key} must be true or false` };
    data[key] = b[key];
  }
  return { data };
}
