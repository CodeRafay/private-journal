'use client';

import { useState } from 'react';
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
  onCreateCategory?: (name: string) => Promise<void>;
  onEditCategory?: (category: Category) => void;
  onDeleteCategory?: (id: string) => Promise<void>;
  isAdmin?: boolean;
  /** Extra actions shown above Appearance (Export, Lock). */
  footer?: React.ReactNode;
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
}: CategorySidebarProps) {
  const [newCategoryName, setNewCategoryName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim() || !onCreateCategory) return;

    setLoading(true);
    try {
      await onCreateCategory(newCategoryName.trim());
      setNewCategoryName('');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!onDeleteCategory) return;
    if (!confirm('Are you sure you want to delete this category? Entries will become uncategorized.')) return;

    setLoading(true);
    try {
      await onDeleteCategory(id);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-surface border-r border-line h-full flex flex-col">
      <div className="px-4 pt-5 pb-3 flex items-baseline justify-between gap-2">
        <span className="text-lg font-semibold text-ink">Raazdaan</span>
        <span lang="ur" dir="rtl" className="font-urdu text-sm leading-loose text-accent-strong">راز دان</span>
      </div>
      <h2 className="px-4 pb-1 text-xs uppercase tracking-wider text-muted">Categories</h2>

      <div className="flex-1 overflow-y-auto">
        <button
          onClick={() => onSelectCategory(null)}
          className={`w-full text-left px-4 py-3 text-sm transition-colors ${
            selectedCategoryId === null
              ? 'bg-accent/20 text-accent-strong border-l-2 border-accent'
              : 'text-ink-soft hover:bg-surface-2'
          }`}
        >
          All Entries
        </button>

        {categories.map((category) => (
          <div key={category.id} className="relative group">
            <button
              onClick={() => onSelectCategory(category.id)}
              className={`w-full text-left px-4 py-3 text-sm transition-colors flex items-center justify-between ${
                selectedCategoryId === category.id
                  ? 'bg-accent/20 text-accent-strong border-l-2 border-accent'
                  : 'text-ink-soft hover:bg-surface-2'
              }`}
            >
              <span className="truncate">
                {category.icon && <span className="mr-2">{category.icon}</span>}
                {category.name}
              </span>
              <span className="text-xs text-muted">
                {category._count?.entries || 0}
              </span>
            </button>

            {isAdmin && (
              // Always visible on touch screens (no hover); revealed on hover from md up.
              <div className="absolute right-8 top-1/2 -translate-y-1/2 flex md:hidden md:group-hover:flex md:group-focus-within:flex items-center gap-1 bg-surface">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onEditCategory?.(category);
                  }}
                  className="p-1 text-muted hover:text-ink"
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
                    handleDeleteCategory(category.id);
                  }}
                  className="p-1 text-muted hover:text-accent-strong"
                  title="Delete category"
                  aria-label={`Delete ${category.name}`}
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {isAdmin && onCreateCategory && (
        <div className="p-4 border-t border-line">
          <form onSubmit={handleCreateCategory} className="flex gap-2">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="New category"
              aria-label="New category"
              className="flex-1 min-w-0 px-3 py-2 bg-bg border border-line rounded text-ink text-sm placeholder-muted focus:outline-none focus:border-accent"
            />
            <button
              type="submit"
              disabled={loading || !newCategoryName.trim()}
              className="px-3 py-2 bg-accent text-on-accent rounded text-sm hover:bg-accent-strong transition-colors disabled:opacity-50"
            >
              Add
            </button>
          </form>
        </div>
      )}

      <div className="p-2 border-t border-line flex flex-col">
        {footer}
        <AppearanceMenu />
      </div>
    </div>
  );
}
