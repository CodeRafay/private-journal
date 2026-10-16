'use client';

import { useState, useEffect, useCallback } from 'react';
import { logout } from '@/lib/auth';
import { useIdleLock } from '@/lib/useIdleLock';
import { useRouter } from 'next/navigation';
import SearchBar from '@/components/SearchBar';
import EntryCard from '@/components/EntryCard';
import CategorySidebar from '@/components/CategorySidebar';
import EntryReader from '@/components/EntryReader';
import type { Entry } from '@/lib/entry-display';

interface Category {
  id: string;
  name: string;
  _count?: { entries: number };
}

export default function ViewerDashboard() {
  const router = useRouter();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [readerIndex, setReaderIndex] = useState<number | null>(null);

  useIdleLock();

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

  useEffect(() => {
    fetch('/api/categories')
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => data && setCategories(data))
      .catch((error) => console.error('Failed to fetch categories:', error));
  }, []);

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

  // Group entries by category for display
  const groupedEntries = entries.reduce((acc, entry) => {
    const categoryName = entry.category?.name || 'Uncategorized';
    if (!acc[categoryName]) {
      acc[categoryName] = [];
    }
    acc[categoryName].push(entry);
    return acc;
  }, {} as Record<string, Entry[]>);

  const sidebar = (
    <CategorySidebar
      categories={categories}
      selectedCategoryId={selectedCategoryId}
      onSelectCategory={(id) => {
        setSelectedCategoryId(id);
        setSidebarOpen(false);
      }}
      isAdmin={false}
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
            <h1 className="text-lg sm:text-xl font-bold text-white">Shared Journal Entries</h1>
          </div>
          <button
            onClick={handleLogout}
            className="px-3 sm:px-4 py-2 bg-dark-surface-2 text-gray-300 rounded-lg hover:bg-gray-600 transition-colors"
          >
            Lock
          </button>
        </header>

        {/* Search bar */}
        <div className="p-4 border-b border-dark-surface-2">
          <SearchBar onSearch={setSearchQuery} placeholder="Search shared entries..." />
        </div>

        {/* Entries list grouped by category */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-2 border-accent-red border-t-transparent rounded-full animate-spin" />
            </div>
          ) : entries.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-400">No shared entries available</p>
            </div>
          ) : selectedCategoryId ? (
            // Show entries without grouping when a category is selected
            <div className="space-y-4">
              {entries.map((entry) => (
                <EntryCard key={entry.id} entry={entry} isAdmin={false} onOpen={() => setReaderIndex(entries.indexOf(entry))} />
              ))}
            </div>
          ) : (
            // Show entries grouped by category
            <div className="space-y-8">
              {Object.entries(groupedEntries).map(([categoryName, categoryEntries]) => (
                <div key={categoryName}>
                  <h2 className="text-lg font-semibold text-accent-red-light mb-4 flex items-center gap-2">
                    <span className="w-2 h-2 bg-accent-red rounded-full" />
                    {categoryName}
                    <span className="text-sm text-gray-500 font-normal">
                      ({categoryEntries.length})
                    </span>
                  </h2>
                  <div className="space-y-4">
                    {categoryEntries.map((entry) => (
                      <EntryCard key={entry.id} entry={entry} isAdmin={false} onOpen={() => setReaderIndex(entries.indexOf(entry))} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
          {!loading && nextCursor && (
            <button
              onClick={loadMore}
              disabled={loadingMore}
              className="mt-4 w-full py-3 bg-dark-surface border border-dark-surface-2 text-gray-300 rounded-lg hover:border-accent-red/50 transition-colors disabled:opacity-50"
            >
              {loadingMore ? 'Loading...' : `Load more (${entries.length} of ${total})`}
            </button>
          )}
        </div>
      </div>
      {readerIndex !== null && (
        <EntryReader
          entries={entries}
          index={readerIndex}
          total={total}
          hasMore={nextCursor !== null}
          onLoadMore={() => fetchEntries(nextCursor ?? undefined)}
          onIndexChange={setReaderIndex}
          onClose={() => setReaderIndex(null)}
        />
      )}
    </div>
  );
}
