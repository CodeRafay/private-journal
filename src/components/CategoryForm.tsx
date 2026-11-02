'use client';

import { useState } from 'react';

export type TitleStyle = 'CUSTOM_TITLE' | 'AUTO_NUMBER' | 'CUSTOM_AND_AUTO';

export interface CategorySettings {
  name: string;
  icon: string | null;
  description: string | null;
  titleStyle: TitleStyle;
  showDate: boolean;
  allowEdit: boolean;
  allowDelete: boolean;
  shared: boolean;
}

interface CategoryFormProps {
  initialData: CategorySettings;
  /** Creating a category rather than editing one. */
  isNew?: boolean;
  /** Resolves to an error message to show, or null on success. */
  onSubmit: (data: CategorySettings) => Promise<string | null>;
  onCancel: () => void;
  /** Shown as "Delete category" when given. */
  onDelete?: () => void;
}

const TITLE_STYLE_LABELS: Record<TitleStyle, string> = {
  CUSTOM_TITLE: 'Custom title',
  AUTO_NUMBER: 'Entry #N (no title)',
  CUSTOM_AND_AUTO: '#N + custom title',
};

const ICON_PRESETS = ['📓', '📔', '📖', '✍️', '💭', '🌙', '☀️', '🌱', '❤️', '🎯', '💡', '🎵', '✈️', '🏠', '💼', '🔒'];

const inputClass =
  'w-full px-4 py-2 bg-bg border border-line rounded-lg text-ink placeholder-muted focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent';

// Create/settings modal for one category. Initial values only: the parent unmounts it on close.
export default function CategoryForm({ initialData, isNew = false, onSubmit, onCancel, onDelete }: CategoryFormProps) {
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

  const toggles: { key: 'showDate' | 'allowEdit' | 'allowDelete' | 'shared'; label: string; hint: string }[] = [
    { key: 'showDate', label: 'Show entry dates', hint: 'Show the date on each entry.' },
    { key: 'allowEdit', label: 'Allow editing entries', hint: "Entries can be changed after they're written." },
    { key: 'allowDelete', label: 'Allow deleting entries', hint: 'Entries can be deleted.' },
    {
      key: 'shared',
      label: 'Share all entries with the viewer',
      hint: 'The viewer PIN can read every entry here; you can still hide single entries.',
    },
  ];

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-form-title"
        className="bg-surface border border-line rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto"
      >
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <h2 id="category-form-title" className="text-xl font-bold text-ink">
            {isNew ? 'New category' : 'Category settings'}
          </h2>

          {error && <p className="text-accent-strong text-sm">{error}</p>}

          <div>
            <label htmlFor="category-name" className="block text-sm font-medium text-ink-soft mb-1">
              Name
            </label>
            <input
              id="category-name"
              value={data.name}
              onChange={(e) => set('name', e.target.value)}
              className={inputClass}
              autoFocus={isNew}
              required
            />
          </div>

          <div>
            <label htmlFor="category-description" className="block text-sm font-medium text-ink-soft mb-1">
              Description
            </label>
            <textarea
              id="category-description"
              value={data.description ?? ''}
              onChange={(e) => set('description', e.target.value)}
              rows={2}
              maxLength={280}
              aria-describedby="category-description-hint"
              className={`${inputClass} resize-none`}
            />
            <p id="category-description-hint" className="mt-1 text-xs text-muted">
              Optional. Shown under the category name.
            </p>
          </div>

          <div>
            <span id="category-icon-label" className="block text-sm font-medium text-ink-soft mb-1">
              Icon
            </span>
            <div role="radiogroup" aria-labelledby="category-icon-label" className="grid grid-cols-8 gap-1.5">
              {ICON_PRESETS.map((icon) => {
                const selected = data.icon === icon;
                return (
                  <button
                    key={icon}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={icon}
                    // Clicking the chosen icon again clears it.
                    onClick={() => set('icon', selected ? null : icon)}
                    className={`aspect-square flex items-center justify-center text-lg rounded-lg border-2 transition-colors ${
                      selected ? 'border-accent bg-accent/15' : 'border-line hover:border-accent/50'
                    }`}
                  >
                    {icon}
                  </button>
                );
              })}
            </div>
            <label className="mt-2 flex items-center gap-2 text-sm text-muted">
              Custom
              <input
                value={data.icon ?? ''}
                onChange={(e) => set('icon', e.target.value)}
                maxLength={16}
                placeholder="any emoji"
                className={`${inputClass} w-28! py-1! text-center`}
              />
            </label>
          </div>

          <div>
            <label htmlFor="category-title-style" className="block text-sm font-medium text-ink-soft mb-1">
              Entry titles
            </label>
            <select
              id="category-title-style"
              value={data.titleStyle}
              onChange={(e) => set('titleStyle', e.target.value as TitleStyle)}
              aria-describedby="category-title-style-hint"
              className={inputClass}
            >
              {Object.entries(TITLE_STYLE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <p id="category-title-style-hint" className="mt-1 text-xs text-muted">
              How entries in this category are titled.
            </p>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-ink-soft mb-1">Rules</legend>
            {toggles.map(({ key, label, hint }) => (
              <label key={key} className="flex items-start gap-2 text-ink-soft cursor-pointer">
                <input
                  type="checkbox"
                  checked={data[key]}
                  onChange={(e) => set(key, e.target.checked)}
                  aria-describedby={`category-${key}-hint`}
                  className="accent-accent mt-1"
                />
                <span>
                  {label}
                  <span id={`category-${key}-hint`} className="block text-xs text-muted">
                    {hint}
                  </span>
                </span>
              </label>
            ))}
            {!data.allowEdit && (
              <p className="text-xs text-muted">Locked entries can still be marked done and shared.</p>
            )}
            {!isNew && data.shared !== initialData.shared && (
              <p className="text-xs text-muted">
                Saving makes every entry in this category {data.shared ? 'shared' : 'private'}, replacing their individual settings.
              </p>
            )}
          </fieldset>

          <div className="flex justify-end gap-3 pt-2">
            {onDelete && (
              <button
                type="button"
                onClick={onDelete}
                className="mr-auto px-4 py-2 text-accent-strong rounded-lg hover:bg-accent/15 transition-colors"
              >
                Delete category
              </button>
            )}
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 bg-surface-2 text-ink-soft rounded-lg hover:bg-surface-3 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-accent text-on-accent rounded-lg hover:bg-accent-strong transition-colors disabled:opacity-50"
            >
              {isNew ? (loading ? 'Creating...' : 'Create') : loading ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
