'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { logout } from '@/lib/auth';
import { useIdleLock } from '@/lib/useIdleLock';
import type { Entry } from '@/lib/entry-display';
import SearchBar from '@/components/SearchBar';
import CategorySidebar from '@/components/CategorySidebar';
import CategoryTabs from '@/components/CategoryTabs';
import CategoryForm, { type CategorySettings } from '@/components/CategoryForm';
import AppearanceMenu from '@/components/AppearanceMenu';
import EntryList from '@/components/EntryList';
import EntryPane from '@/components/EntryPane';
import { useConfirm } from '@/components/ConfirmDialog';

interface Category extends CategorySettings {
  id: string;
  _count?: { entries: number };
}

// A new category starts with the database defaults.
const NEW_CATEGORY: CategorySettings = {
  name: '',
  icon: null,
  description: null,
  titleStyle: 'CUSTOM_TITLE',
  showDate: true,
  allowEdit: true,
  allowDelete: true,
  shared: false,
};

type Page = { entries: Entry[]; nextCursor: string | null; total: number };
const keyOf = (categoryId: string | null, search: string) => `${categoryId ?? ''}|${search}`;

/** The open entry. id null = unsaved draft; key remounts the pane per opened entry. */
type Open = { id: string | null; key: number; entry: Entry | null };

// Desktop sidebar collapsed or not, remembered per device. Read via useSyncExternalStore so the server render
// (always expanded) hydrates without a mismatch; there is nothing to subscribe to.
const SIDEBAR_KEY = 'raazdaan:sidebar';
const noSubscribe = () => () => {};
const readSidebarCollapsed = () => {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === 'collapsed';
  } catch {
    return false;
  }
};

/**
 * The whole journal screen, shared by admin (read/write) and viewer (read-only, shared entries).
 * Layout follows the theme via CSS: Ink = sidebar | list | page; Paper and Parchment = top bar, notebook tabs,
 * then a book (a flat card in Paper, a torn burnt sheet in Parchment).
 */
export default function Journal({ isAdmin }: { isAdmin: boolean }) {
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
  // The category create/settings modal; id null = creating.
  const [categoryForm, setCategoryForm] = useState<{ id: string | null; data: CategorySettings } | null>(null);
  const [open, setOpen] = useState<Open | null>(null);
  const [dirty, setDirty] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [ask, confirmDialog] = useConfirm();
  const storedCollapsed = useSyncExternalStore(noSubscribe, readSidebarCollapsed, () => false);
  const [collapsedChoice, setCollapsedChoice] = useState<boolean | null>(null);
  const collapsed = collapsedChoice ?? storedCollapsed;
  // First pages per category+search: switching back shows them at once, then refreshes in the background.
  const cache = useRef(new Map<string, Page>());
  // The filter on screen; responses for an older filter are ignored (fast switching).
  const currentKey = useRef(keyOf(null, ''));

  // Never auto-lock over unsaved text (autosave clears `dirty` within a second).
  useIdleLock(!dirty && !categoryForm);

  // setState only in .then callbacks: react-hooks/set-state-in-effect rejects it when the call chain is synchronous.
  // Without a cursor this reloads the first page. Resolves to the page's entries.
  const fetchEntries = useCallback(
    (cursor?: string): Promise<Entry[]> => {
      const params = new URLSearchParams();
      if (searchQuery) params.set('search', searchQuery);
      if (selectedCategoryId) params.set('category', selectedCategoryId);
      if (cursor) params.set('cursor', cursor);
      const key = keyOf(selectedCategoryId, searchQuery);

      return fetch(`/api/entries?${params.toString()}`)
        .then((response) => (response.ok ? response.json() : null))
        .then((data) => {
          if (!data || key !== currentKey.current) return (data?.entries ?? []) as Entry[];
          setEntries((prev) => (cursor ? [...prev, ...data.entries] : data.entries));
          setNextCursor(data.nextCursor);
          if (data.total !== undefined) setTotal(data.total);
          if (!cursor) cache.current.set(key, { entries: data.entries, nextCursor: data.nextCursor, total: data.total });
          setRefreshing(false);
          return data.entries as Entry[];
        })
        .catch((error) => {
          console.error('Failed to fetch entries:', error);
          setRefreshing(false);
          return [];
        });
    },
    [searchQuery, selectedCategoryId]
  );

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

  // Change the filter; fetchEntries' effect then loads it. A cached first page shows immediately.
  const changeQuery = (categoryId: string | null, search: string) => {
    const key = keyOf(categoryId, search);
    if (key === currentKey.current) return;
    currentKey.current = key;
    const hit = cache.current.get(key);
    if (hit) {
      setEntries(hit.entries);
      setNextCursor(hit.nextCursor);
      setTotal(hit.total);
    }
    setRefreshing(!hit);
    setSelectedCategoryId(categoryId);
    setSearchQuery(search);
  };

  const loadMore = () => {
    if (!nextCursor) return;
    setLoadingMore(true);
    fetchEntries(nextCursor).finally(() => setLoadingMore(false));
  };

  const openEntry = (entry: Entry) => {
    setDirty(false); // the closing pane saves its own pending text
    setOpen((prev) => ({ id: entry.id, key: (prev?.key ?? 0) + 1, entry }));
  };
  const newDraft = () => {
    setDirty(false);
    setOpen((prev) => ({ id: null, key: (prev?.key ?? 0) + 1, entry: null }));
  };
  const closePane = () => {
    setDirty(false);
    setOpen(null);
  };

  const toggleSidebar = () => {
    setCollapsedChoice(!collapsed);
    try {
      localStorage.setItem(SIDEBAR_KEY, collapsed ? 'open' : 'collapsed');
    } catch {
      // storage blocked (private mode): the choice still applies for this visit
    }
  };

  const handleLock = async () => {
    try {
      await logout();
    } finally {
      router.push('/login');
    }
  };

  // ---- entry changes (from the pane) ----
  const handleSaved = (entry: Entry, created: boolean) => {
    cache.current.clear(); // cached lists may now be out of date
    if (created) {
      setEntries((prev) => [entry, ...prev]);
      setTotal((t) => t + 1);
      fetchCategories();
    } else {
      // Keep it where it is in the list; a changed date only re-sorts on the next load.
      setEntries((prev) => prev.map((e) => (e.id === entry.id ? entry : e)));
      if (open?.entry?.category?.id !== entry.category?.id) fetchCategories();
    }
    setOpen((prev) => (prev && (prev.id === entry.id || (created && prev.id === null)) ? { ...prev, id: entry.id, entry } : prev));
  };

  const handleDeleteEntry = async (id: string) => {
    if (!(await ask('Delete this entry? This cannot be undone.'))) return;
    try {
      const response = await fetch(`/api/entries/${id}`, { method: 'DELETE' });
      if (!response.ok) return;
      cache.current.clear();
      const idx = entries.findIndex((e) => e.id === id);
      const next = entries[idx + 1] ?? entries[idx - 1];
      setEntries((prev) => prev.filter((e) => e.id !== id));
      setTotal((t) => t - 1);
      if (next) openEntry(next);
      else closePane();
      fetchCategories();
    } catch (error) {
      console.error('Failed to delete entry:', error);
    }
  };

  // ---- categories (admin) ----
  // id null = create.
  const handleSaveCategory = async (id: string | null, settings: CategorySettings): Promise<string | null> => {
    try {
      const response = await fetch(id ? `/api/categories/${id}` : '/api/categories', {
        method: id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      if (!response.ok) return (await response.json()).error ?? 'Failed to save category';
      cache.current.clear(); // sharing a category changes its entries
      setCategoryForm(null);
      fetchCategories();
      fetchEntries();
      return null;
    } catch (error) {
      console.error('Failed to save category:', error);
      return 'Failed to save category';
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!(await ask('Delete this category? Its entries become uncategorized.'))) return;
    try {
      const response = await fetch(`/api/categories/${id}`, { method: 'DELETE' });
      if (response.ok) {
        if (selectedCategoryId === id) changeQuery(null, searchQuery);
        cache.current.clear();
        setCategoryForm(null);
        fetchCategories();
        fetchEntries();
      }
    } catch (error) {
      console.error('Failed to delete category:', error);
    }
  };

  const selectCategory = (id: string | null) => {
    changeQuery(id, searchQuery);
    setSidebarOpen(false);
  };
  const editCategory = (c: { id: string }) => {
    const data = categories.find((x) => x.id === c.id);
    if (data) setCategoryForm({ id: data.id, data });
  };
  const newCategory = () => setCategoryForm({ id: null, data: NEW_CATEGORY });

  // ---- navigation in the pane ----
  const idx = open?.id ? entries.findIndex((e) => e.id === open.id) : -1;
  const older = async () => {
    if (idx < 0) return;
    if (entries[idx + 1]) return openEntry(entries[idx + 1]);
    if (nextCursor) {
      const more = await fetchEntries(nextCursor);
      if (more[0]) openEntry(more[0]);
    }
  };

  const selectedCategory = selectedCategoryId ? categories.find((c) => c.id === selectedCategoryId) : undefined;
  const heading = selectedCategoryId ? selectedCategory?.name ?? 'Entries' : 'All entries';
  const button = 'px-3 py-2 rounded-lg text-sm transition-colors';

  // desktop: the Ink column, which can collapse to a rail; otherwise the phone drawer (always full width).
  const sidebar = (desktop: boolean) => (
    <CategorySidebar
      collapsed={desktop && collapsed}
      onToggleCollapsed={desktop ? toggleSidebar : undefined}
      onLock={handleLock}
      categories={categories}
      selectedCategoryId={selectedCategoryId}
      onSelectCategory={selectCategory}
      onCreateCategory={isAdmin ? newCategory : undefined}
      onEditCategory={isAdmin ? editCategory : undefined}
      onDeleteCategory={isAdmin ? handleDeleteCategory : undefined}
      isAdmin={isAdmin}
      footer={
        <>
          {isAdmin && (
            <a href="/api/export" download className="px-3 py-2 text-ink-soft rounded-lg hover:bg-surface-2 transition-colors">
              Export
            </a>
          )}
          <button type="button" onClick={handleLock} className="text-left px-3 py-2 text-ink-soft rounded-lg hover:bg-surface-2 transition-colors">
            Lock
          </button>
        </>
      }
    />
  );

  return (
    <div className="h-dvh flex paper:flex-col bg-bg text-ink overflow-hidden">
      {/* Ink: sidebar column (drawer on phones) */}
      <aside
        className={`hidden md:flex paper:hidden! ${collapsed ? 'w-16' : 'w-60'} shrink-0 flex-col overflow-hidden transition-[width] duration-200`}
      >
        {sidebar(true)}
      </aside>
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 md:hidden paper:hidden" role="dialog" aria-modal="true" aria-label="Categories">
          <div className="absolute inset-0 bg-black/60" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-64 max-w-[80vw] h-full">{sidebar(false)}</div>
        </div>
      )}

      {/* Paper: top bar + notebook tabs */}
      <header className="hidden paper:flex flex-wrap items-center justify-between gap-3 px-4 sm:px-8 pt-5 pb-3">
        <div className="flex items-baseline gap-3">
          <span className="text-2xl font-semibold">Raazdaan</span>
          <span lang="ur" dir="rtl" className="font-urdu text-base leading-loose text-muted">
            راز دان
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {isAdmin && (
            <button type="button" onClick={newDraft} className={`${button} bg-accent text-on-accent hover:bg-accent-strong`}>
              Write
            </button>
          )}
          {isAdmin && (
            <a href="/api/export" download className={`${button} text-ink-soft hover:bg-surface-2`}>
              Export
            </a>
          )}
          <button type="button" onClick={handleLock} className={`${button} text-ink-soft hover:bg-surface-2`}>
            Lock
          </button>
          <AppearanceMenu placement="down" />
        </div>
      </header>
      <div className="hidden paper:block px-2 sm:px-6">
        <CategoryTabs
          categories={categories}
          selectedCategoryId={selectedCategoryId}
          onSelectCategory={selectCategory}
          onCreateCategory={isAdmin ? newCategory : undefined}
          onEditCategory={isAdmin ? editCategory : undefined}
        />
      </div>

      {/* List + page (in Paper: one book) */}
      <div className="parchment flex-1 min-h-0 flex paper:mx-2 sm:paper:mx-6 paper:mb-4 paper:rounded-lg paper:bg-surface paper:shadow-[0_18px_40px_-24px_rgba(70,45,15,0.55)]">
        <section className={`${open ? 'hidden md:flex' : 'flex'} w-full md:w-80 lg:w-96 shrink-0 flex-col min-h-0 border-r border-line`}>
          <div className="flex flex-col gap-3 p-3 border-b border-line">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  aria-label="Open categories"
                  aria-expanded={sidebarOpen}
                  className="md:hidden paper:hidden! px-3 py-2 bg-surface-2 text-ink-soft rounded-lg"
                >
                  ☰
                </button>
                <h1 className="font-semibold truncate paper:sr-only">{heading}</h1>
              </div>
              {isAdmin && (
                <button type="button" onClick={newDraft} className={`${button} paper:hidden! bg-accent text-on-accent hover:bg-accent-strong`}>
                  New entry
                </button>
              )}
            </div>
            {selectedCategory?.description && <p className="text-xs text-muted">{selectedCategory.description}</p>}
            <SearchBar onSearch={(q) => changeQuery(selectedCategoryId, q)} placeholder="Search entries..." />
          </div>
          <div aria-busy={refreshing} className={`flex-1 overflow-y-auto transition-opacity ${refreshing ? 'opacity-50' : ''}`}>
            <EntryList
              entries={entries}
              openId={open?.id ?? null}
              onOpen={openEntry}
              loading={loading}
              total={total}
              hasMore={nextCursor !== null}
              loadingMore={loadingMore}
              onLoadMore={loadMore}
              isAdmin={isAdmin}
            />
          </div>
        </section>

        <main className={`${open ? 'flex' : 'hidden md:flex'} flex-1 min-w-0 flex-col min-h-0`}>
          {open ? (
            <EntryPane
              key={open.key}
              entry={open.entry}
              categories={categories}
              draftCategoryId={selectedCategoryId}
              isAdmin={isAdmin}
              position={idx >= 0 ? `${idx + 1} of ${total}` : ''}
              canNewer={idx > 0}
              canOlder={idx >= 0 && (idx < entries.length - 1 || nextCursor !== null)}
              onNewer={() => idx > 0 && openEntry(entries[idx - 1])}
              onOlder={older}
              onClose={closePane}
              onSaved={handleSaved}
              onDelete={handleDeleteEntry}
              onDirtyChange={setDirty}
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 text-muted p-6 text-center">
              <p>{isAdmin ? 'Pick an entry to read or edit it, or start a new one.' : 'Pick an entry to read it.'}</p>
              {isAdmin && (
                <button type="button" onClick={newDraft} className={`${button} bg-surface-2 text-ink-soft hover:bg-surface-3`}>
                  New entry
                </button>
              )}
            </div>
          )}
        </main>
      </div>

      {categoryForm && (
        <CategoryForm
          initialData={categoryForm.data}
          isNew={categoryForm.id === null}
          onSubmit={(settings) => handleSaveCategory(categoryForm.id, settings)}
          onCancel={() => setCategoryForm(null)}
          onDelete={categoryForm.id ? () => handleDeleteCategory(categoryForm.id!) : undefined}
        />
      )}
      {confirmDialog}

      {/* Ragged outline for the Parchment theme's book (.parchment in globals.css): low-frequency noise gives
          gentle waves, its higher octaves the fraying. scale 18 = edges move at most 9px. */}
      <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
        <filter id="parchment-edge" x="-3%" y="-3%" width="106%" height="106%">
          <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="4" seed="11" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="18" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
    </div>
  );
}
