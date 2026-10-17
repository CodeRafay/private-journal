'use client';

import { useState } from 'react';

interface TabCategory {
  id: string;
  name: string;
  icon?: string | null;
}

interface CategoryTabsProps {
  categories: TabCategory[];
  selectedCategoryId: string | null;
  onSelectCategory: (id: string | null) => void;
  /** Admin only: "+" tab and the settings button on the active tab. */
  onCreateCategory?: (name: string) => Promise<void>;
  onEditCategory?: (category: TabCategory) => void;
}

// Paper theme's category picker: notebook tabs above the book. Scrolls sideways when there are many.
export default function CategoryTabs({ categories, selectedCategoryId, onSelectCategory, onCreateCategory, onEditCategory }: CategoryTabsProps) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');

  const tab = (active: boolean) =>
    `shrink-0 px-4 py-2 rounded-t-lg text-sm transition-colors ${active ? 'bg-surface text-ink' : 'bg-surface-2 text-muted hover:text-ink-soft'}`;

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !onCreateCategory) return;
    await onCreateCategory(name.trim());
    setName('');
    setAdding(false);
  };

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
      {onCreateCategory &&
        (adding ? (
          <form onSubmit={add} className="shrink-0 flex items-center gap-1 pb-1">
            <label>
              <span className="sr-only">New category name</span>
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Escape' && setAdding(false)}
                placeholder="New category"
                className="w-36 px-2 py-1 rounded bg-surface text-ink text-sm placeholder-muted focus:outline-none focus:ring-1 focus:ring-accent"
              />
            </label>
            <button type="submit" disabled={!name.trim()} className="px-2 py-1 text-sm text-accent-strong disabled:opacity-50">
              Add
            </button>
          </form>
        ) : (
          <button type="button" onClick={() => setAdding(true)} aria-label="Add category" className={tab(false)}>
            +
          </button>
        ))}
    </nav>
  );
}
