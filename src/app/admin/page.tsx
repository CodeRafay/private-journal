'use client';

import { useState, useEffect, useCallback } from 'react';
import { logout } from '@/lib/auth';
import { useIdleLock } from '@/lib/useIdleLock';
import { useRouter } from 'next/navigation';
import SearchBar from '@/components/SearchBar';
import EntryCard from '@/components/EntryCard';
import EntryForm from '@/components/EntryForm';
import CategorySidebar from '@/components/CategorySidebar';
import EntryReader from '@/components/EntryReader';
import type { Entry } from '@/lib/entry-display';
import CategoryForm, { type CategorySettings } from '@/components/CategoryForm';

interface Category extends CategorySettings {
  id: string;
  _count?: { entries: number };
}

interface EntryFormData {
  id?: string;
  title: string;
  content: string;
  visibility: 'PRIVATE' | 'SHARED';
  categoryId: string | null;
  createdAt?: string;
}

export default function AdminDashboard() {
  const router = useRouter();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showEntryForm, setShowEntryForm] = useState(false);
  const [editingEntry, setEditingEntry] = useState<EntryFormData | null>(null);
  const [loading, setLoading] = useState(true);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [readerIndex, setReaderIndex] = useState<number | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  // No auto-lock while a form could hold unsaved text.
  useIdleLock(!showEntryForm && !editingCategory);

  // setState only in .then callbacks: react-hooks/set-state-in-effect rejects it when the call chain is synchronous.
  // Without a cursor this reloads the first page.
  const fetchEntries = useCallback((cursor?: string) => {
    const params = new URLSearchParams();
    if (searchQuery) params.set('search', searchQuery);
    if (selectedCategoryId) params.set('category', selectedCategoryId);
    if (cursor) params.set('cursor', cursor);

    return fetch(`/api/entries?${params.toString()}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!data) return;
        setEntries((prev) => (cursor ? [...prev, ...data.entries] : data.entries));
        setNextCursor(data.nextCursor);
        setTotal(data.total);
      })
      .catch((error) => console.error('Failed to fetch entries:', error));
  }, [searchQuery, selectedCategoryId]);

  const loadMore = () => {
    if (!nextCursor) return;
    setLoadingMore(true);
    fetchEntries(nextCursor).finally(() => setLoadingMore(false));
  };

  const fetchCategories = useCallback(() => {
    return fetch('/api/categories')
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => data && setCategories(data))
      .catch((error) => console.error('Failed to fetch categories:', error));
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  // Refetches whenever search or category changes (fetchEntries' deps).
  useEffect(() => {
    fetchEntries().finally(() => setLoading(false));
  }, [fetchEntries]);

  const handleLogout = async () => {
    try {
      await logout();
      router.push('/login');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const handleCreateEntry = async (data: EntryFormData) => {
    try {
      const response = await fetch('/api/entries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        setShowEntryForm(false);
        fetchEntries();
        fetchCategories();
      }
    } catch (error) {
      console.error('Failed to create entry:', error);
    }
  };

  // Put an updated entry back where it was, so loaded pages and the open reader stay put.
  // A changed date only re-sorts on the next load.
  const replaceEntry = (updated: Entry) => setEntries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));

  const handleUpdateEntry = async (data: EntryFormData) => {
    if (!data.id) return;

    try {
      const response = await fetch(`/api/entries/${data.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        setShowEntryForm(false);
        setEditingEntry(null);
        replaceEntry(await response.json());
        fetchCategories();
      }
    } catch (error) {
      console.error('Failed to update entry:', error);
    }
  };

  const handleDeleteEntry = async (id: string) => {
    if (!confirm('Are you sure you want to delete this entry?')) return;

    try {
      const response = await fetch(`/api/entries/${id}`, { method: 'DELETE' });
      if (response.ok) {
        const remaining = entries.length - 1;
        setEntries((prev) => prev.filter((e) => e.id !== id));
        setTotal((t) => t - 1);
        // An open reader moves on to the next older entry (or the previous one at the end).
        setReaderIndex((i) => (i === null || remaining === 0 ? null : Math.min(i, remaining - 1)));
        fetchCategories();
      }
    } catch (error) {
      console.error('Failed to delete entry:', error);
    }
  };

  // Partial update: the API changes only the fields sent.
  const patchEntry = async (id: string, patch: Record<string, unknown>, refreshCategories = false) => {
    try {
      const response = await fetch(`/api/entries/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });

      if (response.ok) {
        replaceEntry(await response.json());
        if (refreshCategories) fetchCategories();
      }
    } catch (error) {
      console.error('Failed to update entry:', error);
    }
  };

  const handleToggleVisibility = (id: string, visibility: 'PRIVATE' | 'SHARED') => patchEntry(id, { visibility });
  const handleToggleCompleted = (id: string, completed: boolean) => patchEntry(id, { completed });
  const handleCategoryChange = (id: string, categoryId: string | null) => patchEntry(id, { categoryId }, true);

  const handleCreateCategory = async (name: string) => {
    try {
      const response = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });

      if (response.ok) {
        fetchCategories();
      }
    } catch (error) {
      console.error('Failed to create category:', error);
    }
  };

  const handleSaveCategory = async (id: string, settings: CategorySettings): Promise<string | null> => {
    try {
      const response = await fetch(`/api/categories/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      if (!response.ok) return (await response.json()).error ?? 'Failed to save category';

      setEditingCategory(null);
      fetchCategories();
      fetchEntries();
      return null;
    } catch (error) {
      console.error('Failed to save category:', error);
      return 'Failed to save category';
    }
  };

  const handleDeleteCategory = async (id: string) => {
    try {
      const response = await fetch(`/api/categories/${id}`, { method: 'DELETE' });
      if (response.ok) {
        if (selectedCategoryId === id) {
          setSelectedCategoryId(null);
        }
        fetchCategories();
        fetchEntries();
      }
    } catch (error) {
      console.error('Failed to delete category:', error);
    }
  };

  const handleEditEntry = (entry: Entry) => {
    setEditingEntry({
      id: entry.id,
      title: entry.title,
      content: entry.content,
      visibility: entry.visibility,
      categoryId: entry.category?.id || null,
      createdAt: entry.createdAt,
    });
    setShowEntryForm(true);
  };

  const categoryList = categories.map((c) => ({ id: c.id, name: c.name, titleStyle: c.titleStyle }));

  const sidebar = (
    <CategorySidebar
      categories={categories}
      selectedCategoryId={selectedCategoryId}
      onSelectCategory={(id) => {
        setSelectedCategoryId(id);
        setSidebarOpen(false);
      }}
      onCreateCategory={handleCreateCategory}
      onEditCategory={(c) => setEditingCategory(categories.find((x) => x.id === c.id) ?? null)}
      onDeleteCategory={handleDeleteCategory}
      isAdmin={true}
    />
  );

  return (
    <div className="min-h-screen bg-dark-bg flex">
      {/* Sidebar: fixed column on md+, drawer below md */}
      <div className="hidden md:block w-64 flex-shrink-0">{sidebar}</div>
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="Categories">
          <div className="absolute inset-0 bg-black/60" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-64 max-w-[80vw] h-full">{sidebar}</div>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="bg-dark-surface border-b border-dark-surface-2 p-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              aria-label="Open categories"
              aria-expanded={sidebarOpen}
              className="md:hidden px-3 py-2 bg-dark-surface-2 text-gray-300 rounded-lg hover:bg-gray-600 transition-colors"
            >
              ☰
            </button>
            <h1 className="text-lg sm:text-xl font-bold text-white">Admin Dashboard</h1>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <a
              href="/api/export"
              download
              title="Download all entries as Markdown"
              className="px-3 sm:px-4 py-2 bg-dark-surface-2 text-gray-300 rounded-lg hover:bg-gray-600 transition-colors"
            >
              Export
            </a>
            <button
              onClick={() => {
                setEditingEntry(null);
                setShowEntryForm(true);
              }}
              className="px-3 sm:px-4 py-2 bg-accent-red text-white rounded-lg hover:bg-accent-red-light transition-colors"
            >
              + New Entry
            </button>
            <button
              onClick={handleLogout}
              className="px-3 sm:px-4 py-2 bg-dark-surface-2 text-gray-300 rounded-lg hover:bg-gray-600 transition-colors"
            >
              Lock
            </button>
          </div>
        </header>

        {/* Search bar */}
        <div className="p-4 border-b border-dark-surface-2">
          <SearchBar onSearch={setSearchQuery} placeholder="Search entries..." />
        </div>

        {/* Entries list */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-2 border-accent-red border-t-transparent rounded-full animate-spin" />
            </div>
          ) : entries.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-400">No entries found</p>
              <button
                onClick={() => {
                  setEditingEntry(null);
                  setShowEntryForm(true);
                }}
                className="mt-4 text-accent-red-light hover:underline"
              >
                Create your first entry
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {entries.map((entry) => (
                <EntryCard
                  key={entry.id}
                  entry={entry}
                  onOpen={() => setReaderIndex(entries.indexOf(entry))}
                  isAdmin={true}
                  categories={categoryList}
                  onEdit={handleEditEntry}
                  onDelete={handleDeleteEntry}
                  onToggleVisibility={handleToggleVisibility}
                  onToggleCompleted={handleToggleCompleted}
                  onCategoryChange={handleCategoryChange}
                />
              ))}
              {nextCursor && (
                <button
                  onClick={loadMore}
                  disabled={loadingMore}
                  className="w-full py-3 bg-dark-surface border border-dark-surface-2 text-gray-300 rounded-lg hover:border-accent-red/50 transition-colors disabled:opacity-50"
                >
                  {loadingMore ? 'Loading...' : `Load more (${entries.length} of ${total})`}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {editingCategory && (
        <CategoryForm
          initialData={editingCategory}
          onSubmit={(settings) => handleSaveCategory(editingCategory.id, settings)}
          onCancel={() => setEditingCategory(null)}
        />
      )}

      {/* Entry form modal */}
      {showEntryForm && (
        <EntryForm
          categories={categoryList}
          initialData={editingEntry}
          onSubmit={editingEntry?.id ? handleUpdateEntry : handleCreateEntry}
          onCancel={() => {
            setShowEntryForm(false);
            setEditingEntry(null);
          }}
        />
      )}
      {readerIndex !== null && (
        <EntryReader
          entries={entries}
          index={readerIndex}
          total={total}
          hasMore={nextCursor !== null}
          onLoadMore={() => fetchEntries(nextCursor ?? undefined)}
          onIndexChange={setReaderIndex}
          onClose={() => setReaderIndex(null)}
          onEdit={handleEditEntry}
          onDelete={handleDeleteEntry}
          paused={showEntryForm}
        />
      )}
    </div>
  );
}
