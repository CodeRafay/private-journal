'use client';

interface TabCategory {
  id: string;
  name: string;
  icon?: string | null;
}

interface CategoryTabsProps {
  categories: TabCategory[];
  selectedCategoryId: string | null;
  onSelectCategory: (id: string | null) => void;
  /** Admin only: "+" tab (opens the new-category dialog) and the settings button on the active tab. */
  onCreateCategory?: () => void;
  onEditCategory?: (category: TabCategory) => void;
}

// Paper theme's category picker: notebook tabs above the book. Scrolls sideways when there are many.
export default function CategoryTabs({ categories, selectedCategoryId, onSelectCategory, onCreateCategory, onEditCategory }: CategoryTabsProps) {
  const tab = (active: boolean) =>
    `shrink-0 px-4 py-2 rounded-t-lg text-sm transition-colors ${active ? 'bg-surface text-ink' : 'bg-surface-2 text-muted hover:text-ink-soft'}`;

  return (
    <nav aria-label="Categories" className="flex items-end gap-1 overflow-x-auto px-2">
      <button type="button" onClick={() => onSelectCategory(null)} aria-current={selectedCategoryId === null ? 'page' : undefined} className={tab(selectedCategoryId === null)}>
        Everything
      </button>
      {categories.map((c) => {
        const active = selectedCategoryId === c.id;
        return (
          <div key={c.id} className={`${tab(active)} flex items-center gap-2 !px-0`}>
            <button type="button" onClick={() => onSelectCategory(c.id)} aria-current={active ? 'page' : undefined} className="pl-4 pr-1 py-0">
              {c.icon && <span className="mr-1">{c.icon}</span>}
              {c.name}
            </button>
            {active && onEditCategory ? (
              <button type="button" onClick={() => onEditCategory(c)} aria-label={`Settings for ${c.name}`} title="Category settings" className="pr-3 text-muted hover:text-ink">
                ✎
              </button>
            ) : (
              <span className="pr-3" />
            )}
          </div>
        );
      })}
      {onCreateCategory && (
        <button type="button" onClick={onCreateCategory} aria-label="New category" title="New category" className={tab(false)}>
          +
        </button>
      )}
    </nav>
  );
}
