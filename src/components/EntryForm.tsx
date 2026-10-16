'use client';

import { useState } from 'react';

interface Category {
  id: string;
  name: string;
  titleStyle?: string;
}

interface EntryFormData {
  id?: string;
  title: string;
  content: string;
  visibility: 'PRIVATE' | 'SHARED';
  categoryId: string | null;
  createdAt?: string;
}

interface EntryFormProps {
  categories: Category[];
  initialData?: EntryFormData | null;
  onSubmit: (data: EntryFormData) => void;
  onCancel: () => void;
}

// <input type="datetime-local"> wants local time as "YYYY-MM-DDTHH:mm".
const toLocalInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

export default function EntryForm({
  categories,
  initialData,
  onSubmit,
  onCancel,
}: EntryFormProps) {
  // Initial values only: the parent unmounts this form on close, so each open starts fresh.
  const [title, setTitle] = useState(initialData?.title ?? '');
  const [content, setContent] = useState(initialData?.content ?? '');
  const [visibility, setVisibility] = useState<'PRIVATE' | 'SHARED'>(initialData?.visibility ?? 'PRIVATE');
  const [categoryId, setCategoryId] = useState<string | null>(initialData?.categoryId ?? null);
  const [initialDate] = useState(() => toLocalInput(initialData?.createdAt ? new Date(initialData.createdAt) : new Date()));
  const [date, setDate] = useState(initialDate);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await onSubmit({
        id: initialData?.id,
        title,
        content,
        visibility,
        categoryId,
        // Only send the date when it was changed: the input drops seconds, which would reorder same-minute entries.
        ...(date !== initialDate && { createdAt: new Date(date).toISOString() }),
      });
    } finally {
      setLoading(false);
    }
  };

  // Entry #N categories number entries automatically and ignore the title.
  const numberedOnly = categories.find((c) => c.id === categoryId)?.titleStyle === 'AUTO_NUMBER';

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-dark-surface border border-dark-surface-2 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <h2 className="text-xl font-bold text-white mb-4">
            {initialData?.id ? 'Edit Entry' : 'New Entry'}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            {numberedOnly ? (
              <p className="text-sm text-gray-400">Entries in this category are numbered automatically (Entry #N).</p>
            ) : (
              <div>
                <label htmlFor="title" className="block text-sm font-medium text-gray-300 mb-1">
                  Title
                </label>
                <input
                  id="title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-2 bg-dark-bg border border-dark-surface-2 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-accent-red focus:ring-1 focus:ring-accent-red"
                  placeholder="Entry title"
                  required
                />
              </div>
            )}

            <div>
              <label htmlFor="content" className="block text-sm font-medium text-gray-300 mb-1">
                Content
              </label>
              <textarea
                id="content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={8}
                className="w-full px-4 py-2 bg-dark-bg border border-dark-surface-2 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-accent-red focus:ring-1 focus:ring-accent-red resize-y"
                placeholder="Write your journal entry..."
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="category" className="block text-sm font-medium text-gray-300 mb-1">
                  Category
                </label>
                <select
                  id="category"
                  value={categoryId || ''}
                  onChange={(e) => setCategoryId(e.target.value || null)}
                  className="w-full px-4 py-2 bg-dark-bg border border-dark-surface-2 rounded-lg text-white focus:outline-none focus:border-accent-red focus:ring-1 focus:ring-accent-red"
                >
                  <option value="">No Category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Visibility
                </label>
                <div className="flex gap-4 mt-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="visibility"
                      value="PRIVATE"
                      checked={visibility === 'PRIVATE'}
                      onChange={() => setVisibility('PRIVATE')}
                      className="text-accent-red focus:ring-accent-red"
                    />
                    <span className="text-gray-300">Private</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="visibility"
                      value="SHARED"
                      checked={visibility === 'SHARED'}
                      onChange={() => setVisibility('SHARED')}
                      className="text-accent-red focus:ring-accent-red"
                    />
                    <span className="text-gray-300">Shared</span>
                  </label>
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="entry-date" className="block text-sm font-medium text-gray-300 mb-1">
                Date
              </label>
              <input
                id="entry-date"
                type="datetime-local"
                value={date}
                max={toLocalInput(new Date())}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-4 py-2 bg-dark-bg border border-dark-surface-2 rounded-lg text-white focus:outline-none focus:border-accent-red focus:ring-1 focus:ring-accent-red [color-scheme:dark]"
                required
              />
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2 bg-dark-surface-2 text-gray-300 rounded-lg hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 bg-accent-red text-white rounded-lg hover:bg-accent-red-light transition-colors disabled:opacity-50"
              >
                {loading ? 'Saving...' : initialData?.id ? 'Update' : 'Create'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
