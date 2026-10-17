'use client';

import { useEffect, useRef } from 'react';
import { displayTitle, type Entry } from '@/lib/entry-display';

interface EntryReaderProps {
  entries: Entry[];
  index: number;
  total: number;
  hasMore: boolean;
  /** Loads the next page; called when stepping past the last loaded entry. */
  onLoadMore: () => Promise<unknown>;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  /** Admin only; hidden when the entry's category locks editing/deleting. */
  onEdit?: (entry: Entry) => void;
  onDelete?: (id: string) => void;
  /** True while a dialog (e.g. the edit form) is open over the reader: ignore its keys. */
  paused?: boolean;
}

// Full-screen reading view over the loaded list (newest first). ← newer, → older, Esc closes.
export default function EntryReader({
  entries,
  index,
  total,
  hasMore,
  onLoadMore,
  onIndexChange,
  onClose,
  onEdit,
  onDelete,
  paused = false,
}: EntryReaderProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const entry = entries[index];
  const canNewer = index > 0;
  const canOlder = index < entries.length - 1 || hasMore;

  const newer = () => canNewer && onIndexChange(index - 1);
  const older = async () => {
    if (index < entries.length - 1) onIndexChange(index + 1);
    else if (hasMore) {
      await onLoadMore();
      onIndexChange(index + 1);
    }
  };

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (paused) return;
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') newer();
      else if (e.key === 'ArrowRight') older();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // The list can shrink under us (e.g. reloaded after a change); nothing to show then.
  if (!entry) return null;

  const showDate = entry.category?.showDate !== false;
  const canEdit = onEdit && entry.category?.allowEdit !== false;
  const canDelete = onDelete && entry.category?.allowDelete !== false;
  const navButton =
    'px-4 py-2 bg-surface-2 text-ink-soft rounded-lg hover:bg-surface-3 transition-colors disabled:opacity-40 disabled:hover:bg-surface-2';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reader-title"
      className="fixed inset-0 z-40 bg-bg flex flex-col"
    >
      <div className="flex items-center justify-between gap-2 p-4 border-b border-line">
        <span className="text-sm text-muted">
          Entry {index + 1} of {total}
        </span>
        <div className="flex items-center gap-2">
          {canEdit && (
            <button onClick={() => onEdit(entry)} className={navButton}>
              Edit
            </button>
          )}
          {canDelete && (
            <button
              onClick={() => onDelete(entry.id)}
              className="px-4 py-2 bg-accent/20 text-accent-strong rounded-lg hover:bg-accent/30 transition-colors"
            >
              Delete
            </button>
          )}
          <button ref={closeRef} onClick={onClose} className={navButton} aria-label="Close reader">
            ✕
          </button>
        </div>
      </div>

      <article className="flex-1 overflow-y-auto">
        <div className="max-w-2xl mx-auto px-4 py-8">
          <div className="flex flex-wrap items-center gap-2 mb-3 text-xs">
            {entry.category && (
              <span className="px-2 py-1 bg-accent/20 text-accent-strong rounded">
                {entry.category.icon && <span className="mr-1">{entry.category.icon}</span>}
                {entry.category.name}
              </span>
            )}
            {showDate && (
              <time dateTime={entry.createdAt} className="text-muted">
                {new Date(entry.createdAt).toLocaleDateString('en-US', { dateStyle: 'full' })}
              </time>
            )}
          </div>
          <h2 id="reader-title" className="font-writing text-[calc(1.875rem*var(--writing-scale))] font-bold text-ink mb-6">
            {displayTitle(entry)}
          </h2>
          <p className="font-writing text-[calc(1.0625rem*var(--writing-scale))] text-ink-soft leading-relaxed whitespace-pre-wrap">{entry.content}</p>
        </div>
      </article>

      <div className="flex items-center justify-between gap-2 p-4 border-t border-line">
        <button onClick={newer} disabled={!canNewer} className={navButton}>
          ← Newer
        </button>
        <button onClick={older} disabled={!canOlder} className={navButton}>
          Older →
        </button>
      </div>
    </div>
  );
}
