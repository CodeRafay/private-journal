'use client';

import AppearanceMenu from '@/components/AppearanceMenu';

interface Category {
  id: string;
  name: string;
  icon?: string | null;
  _count?: { entries: number };
}

interface CategorySidebarProps {
  categories: Category[];
  selectedCategoryId: string | null;
  onSelectCategory: (categoryId: string | null) => void;
  /** Opens the new-category dialog. */
  onCreateCategory?: () => void;
  onEditCategory?: (category: Category) => void;
  onDeleteCategory?: (id: string) => Promise<void>;
  isAdmin?: boolean;
  /** Extra actions shown above Appearance (Export, Lock). */
  footer?: React.ReactNode;
  /** Icon-only rail. The toggle button shows only when onToggleCollapsed is given. */
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
  /** The rail's only footer action; expand for Export and Appearance. */
  onLock?: () => void;
}

export default function CategorySidebar({
  categories,
  selectedCategoryId,
  onSelectCategory,
  onCreateCategory,
  onEditCategory,
  onDeleteCategory,
  isAdmin = false,
  footer,
  collapsed = false,
  onToggleCollapsed,
  onLock,
}: CategorySidebarProps) {
  const toggle = onToggleCollapsed && (
    <button
      type="button"
      onClick={onToggleCollapsed}
      aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      aria-expanded={!collapsed}
      title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      className="w-8 h-8 shrink-0 flex items-center justify-center rounded-lg text-muted hover:text-ink hover:bg-surface-2"
    >
      {collapsed ? '»' : '«'}
    </button>
  );

  if (collapsed) {
    const railItem = (active: boolean) =>
      `w-10 h-10 shrink-0 flex items-center justify-center rounded-lg transition-colors ${
        active ? 'bg-accent/20 text-accent-strong' : 'text-ink-soft hover:bg-surface-2'
      }`;
    return (
      <nav aria-label="Categories" className="bg-surface border-r border-line h-full flex flex-col items-center gap-1 py-4">
        {toggle}
        <div className="flex-1 w-full overflow-y-auto [scrollbar-width:none] flex flex-col items-center gap-1 pt-2">
          <button
            type="button"
            onClick={() => onSelectCategory(null)}
            aria-label="All Entries"
            aria-current={selectedCategoryId === null ? 'page' : undefined}
            title="All Entries"
            className={railItem(selectedCategoryId === null)}
          >
            📚
          </button>
          {categories.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => onSelectCategory(category.id)}
              aria-label={category.name}
              aria-current={selectedCategoryId === category.id ? 'page' : undefined}
              title={category.name}
              className={railItem(selectedCategoryId === category.id)}
            >
              {category.icon || category.name.charAt(0).toUpperCase()}
            </button>
          ))}
        </div>
        {onLock && (
          <button type="button" onClick={onLock} aria-label="Lock" title="Lock" className={railItem(false)}>
            🔒
          </button>
        )}
      </nav>
    );
  }

  // Selected = filled pill.
  const item = (active: boolean) =>
    `w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center justify-between gap-2 ${
      active ? 'bg-accent text-on-accent font-medium' : 'text-ink-soft hover:bg-surface-2'
    }`;

  return (
    <div className="bg-surface border-r border-line h-full flex flex-col">
      <div className="px-4 pt-5 pb-3 flex items-center gap-2">
        <span className="text-lg font-semibold text-ink">Raazdaan</span>
        <span lang="ur" dir="rtl" className="ml-auto font-urdu text-sm leading-loose text-accent-strong">راز دان</span>
        {toggle}
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-2">
        <button
          type="button"
          onClick={() => onSelectCategory(null)}
          aria-current={selectedCategoryId === null ? 'page' : undefined}
          className={item(selectedCategoryId === null)}
        >
          All Entries
        </button>

        <div className="mt-3 pl-3 pb-1 flex items-center justify-between">
          <h2 className="text-xs uppercase tracking-wider text-muted">Categories</h2>
          {isAdmin && onCreateCategory && (
            <button
              type="button"
              onClick={onCreateCategory}
              aria-label="New category"
              title="New category"
              className="w-7 h-7 flex items-center justify-center rounded-lg text-muted hover:text-ink hover:bg-surface-2"
            >
              +
            </button>
          )}
        </div>

        {/* Indented under the heading with a guide line */}
        <ul className="ml-4 pl-2 border-l border-line space-y-0.5">
          {categories.length === 0 && (
            <li className="px-3 py-2 text-xs text-muted">
              {isAdmin && onCreateCategory ? 'No categories yet. Click + to create one.' : 'No categories yet.'}
            </li>
          )}
          {categories.map((category) => {
            const active = selectedCategoryId === category.id;
            return (
              <li key={category.id} className="relative group">
                <button
                  type="button"
                  onClick={() => onSelectCategory(category.id)}
                  aria-current={active ? 'page' : undefined}
                  className={item(active)}
                >
                  <span className="truncate">
                    {category.icon && <span className="mr-2">{category.icon}</span>}
                    {category.name}
                  </span>
                  <span className={`text-xs ${active ? 'text-on-accent/80' : 'text-muted'}`}>
                    {category._count?.entries || 0}
                  </span>
                </button>

                {isAdmin && (
                  // Always visible on touch screens (no hover); revealed on hover from md up.
                  <div
                    className={`absolute right-7 top-1/2 -translate-y-1/2 flex md:hidden md:group-hover:flex md:group-focus-within:flex items-center gap-1 rounded ${
                      active ? 'bg-accent' : 'bg-surface-2'
                    }`}
                  >
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditCategory?.(category);
                      }}
                      className={`p-1 ${active ? 'text-on-accent/80 hover:text-on-accent' : 'text-muted hover:text-ink'}`}
                      title="Category settings"
                      aria-label={`Settings for ${category.name}`}
                    >
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                      </svg>
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteCategory?.(category.id); // asks for confirmation itself
                      }}
                      className={`p-1 ${active ? 'text-on-accent/80 hover:text-on-accent' : 'text-muted hover:text-accent-strong'}`}
                      title="Delete category"
                      aria-label={`Delete ${category.name}`}
                    >
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="p-2 border-t border-line flex flex-col">
        {footer}
        <AppearanceMenu />
      </div>
    </div>
  );
}
