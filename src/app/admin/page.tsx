'use client';

import { useState, useEffect, useCallback } from 'react';
import { logout } from '@/lib/auth';
import { useRouter } from 'next/navigation';
import SearchBar from '@/components/SearchBar';
import EntryCard from '@/components/EntryCard';
import EntryForm from '@/components/EntryForm';
import CategorySidebar from '@/components/CategorySidebar';

interface Category {
  id: string;
  name: string;
  _count?: { entries: number };
}

interface Entry {
  id: string;
  title: string;
  content: string;
  visibility: 'PRIVATE' | 'SHARED';
  completed: boolean;
  createdAt: string;
  updatedAt: string;
  category?: { id: string; name: string } | null;
}

interface EntryFormData {
  id?: string;
  title: string;
  content: string;
  visibility: 'PRIVATE' | 'SHARED';
  categoryId: string | null;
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

  // setState only in .then callbacks: react-hooks/set-state-in-effect rejects it when the call chain is synchronous.
  // Without a cursor this reloads the first page.
  // shortcut: mutations reload page 1, so loaded older pages collapse; patch entries in place if that gets annoying.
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
        fetchEntries();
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
        fetchEntries();
        fetchCategories();
      }
    } catch (error) {
      console.error('Failed to delete entry:', error);
    }
  };

  const handleToggleVisibility = async (id: string, visibility: 'PRIVATE' | 'SHARED') => {
    const entry = entries.find((e) => e.id === id);
    if (!entry) return;

    try {
      const response = await fetch(`/api/entries/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: entry.title,
          content: entry.content,
          visibility,
          categoryId: entry.category?.id || null,
          completed: entry.completed,
        }),
      });

      if (response.ok) {
        fetchEntries();
      }
    } catch (error) {
      console.error('Failed to toggle visibility:', error);
    }
  };

  const handleToggleCompleted = async (id: string, completed: boolean) => {
    const entry = entries.find((e) => e.id === id);
    if (!entry) return;

    try {
      const response = await fetch(`/api/entries/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: entry.title,
          content: entry.content,
          visibility: entry.visibility,
          categoryId: entry.category?.id || null,
          completed,
        }),
      });

      if (response.ok) {
        fetchEntries();
      }
    } catch (error) {
      console.error('Failed to toggle completed:', error);
    }
  };

  const handleCategoryChange = async (id: string, categoryId: string | null) => {
    const entry = entries.find((e) => e.id === id);
    if (!entry) return;

    try {
      const response = await fetch(`/api/entries/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: entry.title,
          content: entry.content,
          visibility: entry.visibility,
          categoryId,
          completed: entry.completed,
        }),
      });

      if (response.ok) {
        fetchEntries();
        fetchCategories();
      }
    } catch (error) {
      console.error('Failed to change category:', error);
    }
  };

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

  const handleRenameCategory = async (id: string, name: string) => {
    try {
      const response = await fetch(`/api/categories/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });

      if (response.ok) {
        fetchCategories();
        fetchEntries();
      }
    } catch (error) {
      console.error('Failed to rename category:', error);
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
    });
    setShowEntryForm(true);
  };

  const categoryList = categories.map((c) => ({ id: c.id, name: c.name }));

  return (
    <div className="min-h-screen bg-dark-bg flex">
      {/* Sidebar */}
      <div className="w-64 flex-shrink-0">
        <CategorySidebar
          categories={categories}
          selectedCategoryId={selectedCategoryId}
          onSelectCategory={setSelectedCategoryId}
          onCreateCategory={handleCreateCategory}
          onRenameCategory={handleRenameCategory}
          onDeleteCategory={handleDeleteCategory}
          isAdmin={true}
        />
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="bg-dark-surface border-b border-dark-surface-2 p-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-white">Admin Dashboard</h1>
          <div className="flex items-center gap-4">
            <button
              onClick={() => {
                setEditingEntry(null);
                setShowEntryForm(true);
              }}
              className="px-4 py-2 bg-accent-red text-white rounded-lg hover:bg-accent-red-light transition-colors"
            >
              + New Entry
            </button>
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-dark-surface-2 text-gray-300 rounded-lg hover:bg-gray-600 transition-colors"
            >
              Logout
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
    </div>
  );
}