'use client';

import { displayTitle, type Entry } from '@/lib/entry-display';

interface Category {
  id: string;
  name: string;
}

interface EntryCardProps {
  entry: Entry;
  isAdmin?: boolean;
  categories?: Category[];
  onEdit?: (entry: Entry) => void;
  onDelete?: (id: string) => void;
  onToggleVisibility?: (id: string, visibility: 'PRIVATE' | 'SHARED') => void;
  onToggleCompleted?: (id: string, completed: boolean) => void;
  onCategoryChange?: (id: string, categoryId: string | null) => void;
  onOpen?: () => void;
}

export default function EntryCard({
  entry,
  isAdmin = false,
  categories = [],
  onEdit,
  onDelete,
  onToggleVisibility,
  onToggleCompleted,
  onCategoryChange,
  onOpen,
}: EntryCardProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // The category's rules: hidden dates, and locked entries can't be edited, moved or deleted.
  const showDate = entry.category?.showDate !== false;
  const canEdit = entry.category?.allowEdit !== false;
  const canDelete = entry.category?.allowDelete !== false;

  return (
    <div className={`bg-dark-surface border border-dark-surface-2 rounded-lg p-4 transition-all hover:border-accent-red/50 ${entry.completed ? 'opacity-60' : ''}`}>
      <div className="flex items-start justify-between mb-2">
        <h3 className={`text-lg font-semibold text-white ${entry.completed ? 'line-through' : ''}`}>
          {onOpen ? (
            <button onClick={onOpen} className="text-left hover:text-accent-red-light focus:outline-none focus-visible:underline">
              {displayTitle(entry)}
            </button>
          ) : (
            displayTitle(entry)
          )}
        </h3>
        <div className="flex items-center gap-2">
          {entry.category && (
            <span className="px-2 py-1 text-xs bg-accent-red/20 text-accent-red-light rounded">
              {entry.category.icon && <span className="mr-1">{entry.category.icon}</span>}
              {entry.category.name}
            </span>
          )}
          <span
            className={`px-2 py-1 text-xs rounded ${
              entry.visibility === 'SHARED'
                ? 'bg-green-900/30 text-green-400'
                : 'bg-gray-700 text-gray-300'
            }`}
          >
            {entry.visibility === 'SHARED' ? 'Shared' : 'Private'}
          </span>
        </div>
      </div>

      <p className="text-gray-300 text-sm mb-3 whitespace-pre-wrap line-clamp-4">
        {entry.content}
      </p>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
        {showDate ? <time dateTime={entry.createdAt}>{formatDate(entry.createdAt)}</time> : <span />}

        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2">
            {onToggleCompleted && (
              <button
                onClick={() => onToggleCompleted(entry.id, !entry.completed)}
                className={`px-2 py-1 rounded text-xs transition-colors ${
                  entry.completed
                    ? 'bg-green-900/30 text-green-400 hover:bg-green-900/50'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                {entry.completed ? '✓ Done' : 'Mark Done'}
              </button>
            )}

            {onToggleVisibility && (
              <button
                onClick={() =>
                  onToggleVisibility(
                    entry.id,
                    entry.visibility === 'SHARED' ? 'PRIVATE' : 'SHARED'
                  )
                }
                className="px-2 py-1 bg-dark-surface-2 text-gray-300 rounded text-xs hover:bg-gray-600 transition-colors"
              >
                {entry.visibility === 'SHARED' ? 'Make Private' : 'Share'}
              </button>
            )}

            {canEdit && onCategoryChange && categories.length > 0 && (
              <select
                value={entry.category?.id || ''}
                onChange={(e) => onCategoryChange(entry.id, e.target.value || null)}
                className="px-2 py-1 bg-dark-surface-2 text-gray-300 rounded text-xs border-none focus:outline-none focus:ring-1 focus:ring-accent-red"
              >
                <option value="">No Category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            )}

            {canEdit && onEdit && (
              <button
                onClick={() => onEdit(entry)}
                className="px-2 py-1 bg-dark-surface-2 text-gray-300 rounded text-xs hover:bg-gray-600 transition-colors"
              >
                Edit
              </button>
            )}

            {canDelete && onDelete && (
              <button
                onClick={() => onDelete(entry.id)}
                className="px-2 py-1 bg-accent-red/20 text-accent-red-light rounded text-xs hover:bg-accent-red/30 transition-colors"
              >
                Delete
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
