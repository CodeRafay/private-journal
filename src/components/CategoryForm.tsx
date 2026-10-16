'use client';

import { useState } from 'react';

export type TitleStyle = 'CUSTOM_TITLE' | 'AUTO_NUMBER' | 'CUSTOM_AND_AUTO';

export interface CategorySettings {
  name: string;
  icon: string | null;
  titleStyle: TitleStyle;
  showDate: boolean;
  allowEdit: boolean;
  allowDelete: boolean;
}

interface CategoryFormProps {
  initialData: CategorySettings;
  /** Resolves to an error message to show, or null on success. */
  onSubmit: (data: CategorySettings) => Promise<string | null>;
  onCancel: () => void;
}

const TITLE_STYLE_LABELS: Record<TitleStyle, string> = {
  CUSTOM_TITLE: 'Custom title',
  AUTO_NUMBER: 'Entry #N (no title)',
  CUSTOM_AND_AUTO: '#N + custom title',
};

const inputClass =
  'w-full px-4 py-2 bg-dark-bg border border-dark-surface-2 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-accent-red focus:ring-1 focus:ring-accent-red';

// Settings modal for one category. Initial values only: the parent unmounts it on close.
export default function CategoryForm({ initialData, onSubmit, onCancel }: CategoryFormProps) {
  const [data, setData] = useState(initialData);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = <K extends keyof CategorySettings>(key: K, value: CategorySettings[K]) =>
    setData((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      setError((await onSubmit(data)) ?? '');
    } finally {
      setLoading(false);
    }
  };

  const toggles: { key: 'showDate' | 'allowEdit' | 'allowDelete'; label: string }[] = [
    { key: 'showDate', label: 'Show entry dates' },
    { key: 'allowEdit', label: 'Allow editing entries' },
    { key: 'allowDelete', label: 'Allow deleting entries' },
  ];

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-form-title"
        className="bg-dark-surface border border-dark-surface-2 rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto"
      >
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <h2 id="category-form-title" className="text-xl font-bold text-white">
            Category settings
          </h2>

          {error && <p className="text-accent-red-light text-sm">{error}</p>}

          <div className="grid grid-cols-[1fr_6rem] gap-3">
            <div>
              <label htmlFor="category-name" className="block text-sm font-medium text-gray-300 mb-1">
                Name
              </label>
              <input
                id="category-name"
                value={data.name}
                onChange={(e) => set('name', e.target.value)}
                className={inputClass}
                required
              />
            </div>
            <div>
              <label htmlFor="category-icon" className="block text-sm font-medium text-gray-300 mb-1">
                Icon
              </label>
              <input
                id="category-icon"
                value={data.icon ?? ''}
                onChange={(e) => set('icon', e.target.value)}
                maxLength={16}
                placeholder="📓"
                className={`${inputClass} text-center`}
              />
            </div>
          </div>

          <div>
            <label htmlFor="category-title-style" className="block text-sm font-medium text-gray-300 mb-1">
              Entry titles
            </label>
            <select
              id="category-title-style"
              value={data.titleStyle}
              onChange={(e) => set('titleStyle', e.target.value as TitleStyle)}
              className={inputClass}
            >
              {Object.entries(TITLE_STYLE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-gray-300 mb-1">Rules</legend>
            {toggles.map(({ key, label }) => (
              <label key={key} className="flex items-center gap-2 text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={data[key]}
                  onChange={(e) => set(key, e.target.checked)}
                  className="accent-accent-red"
                />
                {label}
              </label>
            ))}
            {!data.allowEdit && (
              <p className="text-xs text-gray-500">Locked entries can still be marked done and shared.</p>
            )}
          </fieldset>

          <div className="flex justify-end gap-3 pt-2">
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
              {loading ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
