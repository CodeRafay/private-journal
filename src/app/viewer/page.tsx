'use client';

import { useState, useEffect, useCallback } from 'react';
import { logout } from '@/lib/auth';
import { useRouter } from 'next/navigation';
import SearchBar from '@/components/SearchBar';
import EntryCard from '@/components/EntryCard';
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

export default function ViewerDashboard() {
  const router = useRouter();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchEntries = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.set('search', searchQuery);
      if (selectedCategoryId) params.set('category', selectedCategoryId);

      const response = await fetch(`/api/entries?${params.toString()}`);
      if (response.ok) {
        const data = await response.json();
        setEntries(data);
      }
    } catch (error) {
      console.error('Failed to fetch entries:', error);
    }
  }, [searchQuery, selectedCategoryId]);

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/categories');
      if (response.ok) {
        const data = await response.json();
        setCategories(data);
      }
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchEntries(), fetchCategories()]);
      setLoading(false);
    };
    loadData();
  }, [fetchEntries]);

  useEffect(() => {
    fetchEntries();
  }, [searchQuery, selectedCategoryId, fetchEntries]);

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

  return (
    <div className="min-h-screen bg-dark-bg flex">
      {/* Sidebar */}
      <div className="w-64 flex-shrink-0">
        <CategorySidebar
          categories={categories}
          selectedCategoryId={selectedCategoryId}
          onSelectCategory={setSelectedCategoryId}
          isAdmin={false}
        />
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="bg-dark-surface border-b border-dark-surface-2 p-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-white">Shared Journal Entries</h1>
          <button
            onClick={handleLogout}
            className="px-4 py-2 bg-dark-surface-2 text-gray-300 rounded-lg hover:bg-gray-600 transition-colors"
          >
            Logout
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
                <EntryCard key={entry.id} entry={entry} isAdmin={false} />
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
                      <EntryCard key={entry.id} entry={entry} isAdmin={false} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}