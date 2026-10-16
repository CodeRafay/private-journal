// Input validation for route handlers. Pure functions (no Prisma import) so node:test can run them directly.

export const TITLE_STYLES = ['CUSTOM_TITLE', 'AUTO_NUMBER', 'CUSTOM_AND_AUTO'] as const;
export type TitleStyle = (typeof TITLE_STYLES)[number];

export type CategoryInput = {
  name: string;
  icon?: string | null;
  titleStyle?: TitleStyle;
  showDate?: boolean;
  allowEdit?: boolean;
  allowDelete?: boolean;
};

type Result<T> = { data: T; error?: undefined } | { data?: undefined; error: string };

const MAX_ICON_LENGTH = 16; // a few emoji, incl. multi-codepoint ones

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
  if (b.titleStyle !== undefined) {
    if (!TITLE_STYLES.includes(b.titleStyle as TitleStyle)) return { error: 'Invalid title style' };
    data.titleStyle = b.titleStyle as TitleStyle;
  }
  for (const key of ['showDate', 'allowEdit', 'allowDelete'] as const) {
    if (b[key] === undefined) continue;
    if (typeof b[key] !== 'boolean') return { error: `${key} must be true or false` };
    data[key] = b[key];
  }
  return { data };
}
