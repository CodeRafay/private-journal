'use client';

import { displayTitle, type Entry } from '@/lib/entry-display';

interface EntryListProps {
  entries: Entry[];
  openId: string | null;
  onOpen: (entry: Entry) => void;
  loading: boolean;
  total: number;
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  isAdmin: boolean;
}

const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' });

// Middle pane: one row per entry (title as its category shows it, date, 2-line excerpt).
export default function EntryList({ entries, openId, onOpen, loading, total, hasMore, loadingMore, onLoadMore, isAdmin }: EntryListProps) {
  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (entries.length === 0) {
    return <p className="px-4 py-12 text-center text-muted">{isAdmin ? 'No entries yet. Start writing.' : 'No shared entries.'}</p>;
  }

  return (
    <div className="flex flex-col gap-0.5 p-2">
      <h2 className="hidden paper:block px-3 pt-2 pb-2 text-xs uppercase tracking-widest text-muted">Contents</h2>
      {entries.map((e) => {
        const active = e.id === openId;
        return (
          <button
            key={e.id}
            type="button"
            onClick={() => onOpen(e)}
            aria-current={active ? 'true' : undefined}
            className={`w-full text-left px-3 py-3 rounded-lg transition-colors flex flex-col gap-1 ${active ? 'bg-surface-2' : 'hover:bg-surface'}`}
          >
            <span className="flex items-center justify-between gap-2 text-xs text-muted">
              <span className="truncate">
                {e.category ? `${e.category.icon ? e.category.icon + ' ' : ''}${e.category.name}` : 'Uncategorized'}
                {isAdmin && e.visibility === 'SHARED' && <span className="ml-2 text-ok">Shared</span>}
              </span>
              {e.category?.showDate !== false && <time dateTime={e.createdAt}>{shortDate(e.createdAt)}</time>}
            </span>
            <span
              className={`font-writing text-[calc(1rem*var(--writing-scale))] font-semibold ${active ? 'text-accent-strong' : 'text-ink'} ${
                e.completed ? 'line-through opacity-60' : ''
              }`}
            >
              {displayTitle(e)}
            </span>
            <span className="font-writing text-[calc(0.875rem*var(--writing-scale))] text-ink-soft line-clamp-2">{e.content}</span>
          </button>
        );
      })}
      {hasMore && (
        <button
          type="button"
          onClick={onLoadMore}
          disabled={loadingMore}
          className="mt-2 mx-1 py-2.5 rounded-lg bg-surface-2 text-ink-soft text-sm hover:bg-surface-3 transition-colors disabled:opacity-50"
        >
          {loadingMore ? 'Loading…' : `Load more (${entries.length} of ${total})`}
        </button>
      )}
    </div>
  );
}
