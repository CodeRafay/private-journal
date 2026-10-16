'use client';

import { useState } from 'react';

interface Category {
  id: string;
  name: string;
  _count?: { entries: number };
}

interface CategorySidebarProps {
  categories: Category[];
  selectedCategoryId: string | null;
  onSelectCategory: (categoryId: string | null) => void;
  onCreateCategory?: (name: string) => Promise<void>;
  onRenameCategory?: (id: string, name: string) => Promise<void>;
  onDeleteCategory?: (id: string) => Promise<void>;
  isAdmin?: boolean;
}

export default function CategorySidebar({
  categories,
  selectedCategoryId,
  onSelectCategory,
  onCreateCategory,
  onRenameCategory,
  onDeleteCategory,
  isAdmin = false,
}: CategorySidebarProps) {
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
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

  const handleStartEditing = (category: Category) => {
    setEditingId(category.id);
    setEditingName(category.name);
  };

  const handleSaveEdit = async () => {
    if (!editingId || !editingName.trim() || !onRenameCategory) return;

    setLoading(true);
    try {
      await onRenameCategory(editingId, editingName.trim());
      setEditingId(null);
      setEditingName('');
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
    <div className="bg-dark-surface border-r border-dark-surface-2 h-full flex flex-col">
      <div className="p-4 border-b border-dark-surface-2">
        <h2 className="text-lg font-semibold text-white">Categories</h2>
      </div>

      <div className="flex-1 overflow-y-auto">
        <button
          onClick={() => onSelectCategory(null)}
          className={`w-full text-left px-4 py-3 text-sm transition-colors ${
            selectedCategoryId === null
              ? 'bg-accent-red/20 text-accent-red-light border-l-2 border-accent-red'
              : 'text-gray-300 hover:bg-dark-surface-2'
          }`}
        >
          All Entries
        </button>

        {categories.map((category) => (
          <div key={category.id} className="relative group">
            {editingId === category.id ? (
              <div className="px-4 py-2 flex items-center gap-2">
                <input
                  type="text"
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                  className="flex-1 px-2 py-1 bg-dark-bg border border-dark-surface-2 rounded text-white text-sm focus:outline-none focus:border-accent-red"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSaveEdit();
                    if (e.key === 'Escape') setEditingId(null);
                  }}
                />
                <button
                  onClick={handleSaveEdit}
                  disabled={loading}
                  className="text-green-400 hover:text-green-300 text-xs"
                >
                  Save
                </button>
                <button
                  onClick={() => setEditingId(null)}
                  className="text-gray-400 hover:text-gray-300 text-xs"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => onSelectCategory(category.id)}
                className={`w-full text-left px-4 py-3 text-sm transition-colors flex items-center justify-between ${
                  selectedCategoryId === category.id
                    ? 'bg-accent-red/20 text-accent-red-light border-l-2 border-accent-red'
                    : 'text-gray-300 hover:bg-dark-surface-2'
                }`}
              >
                <span className="truncate">{category.name}</span>
                <span className="text-xs text-gray-500">
                  {category._count?.entries || 0}
                </span>
              </button>
            )}

            {isAdmin && editingId !== category.id && (
              <div className="absolute right-2 top-1/2 -translate-y-1/2 hidden group-hover:flex items-center gap-1">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleStartEditing(category);
                  }}
                  className="p-1 text-gray-400 hover:text-white"
                  title="Rename"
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
                  className="p-1 text-gray-400 hover:text-accent-red-light"
                  title="Delete"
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
        <div className="p-4 border-t border-dark-surface-2">
          <form onSubmit={handleCreateCategory} className="flex gap-2">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="New category"
              aria-label="New category"
              className="flex-1 min-w-0 px-3 py-2 bg-dark-bg border border-dark-surface-2 rounded text-white text-sm placeholder-gray-500 focus:outline-none focus:border-accent-red"
            />
            <button
              type="submit"
              disabled={loading || !newCategoryName.trim()}
              className="px-3 py-2 bg-accent-red text-white rounded text-sm hover:bg-accent-red-light transition-colors disabled:opacity-50"
            >
              Add
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
