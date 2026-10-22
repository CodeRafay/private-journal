'use client';

import { useEffect, useRef, useState } from 'react';
import { FONTS, THEMES, savePrefs, type FontId, type Theme } from '@/lib/prefs';

const THEME_LABELS: Record<Theme, { name: string; swatch: string; ink: string }> = {
  ink: { name: 'Ink', swatch: '#131211', ink: '#EDE9E3' },
  paper: { name: 'Paper', swatch: '#E2D2AF', ink: '#2E2418' },
  parchment: { name: 'Parchment', swatch: 'radial-gradient(ellipse, #EBD3A0 45%, #8A5A2B)', ink: '#2E2418' },
};

// Theme + font picker. Choices apply instantly and are remembered on this device.
// placement: 'up' in the sidebar footer, 'down' in Paper's top bar.
export default function AppearanceMenu({ placement = 'up' }: { placement?: 'up' | 'down' }) {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>('ink');
  const [font, setFont] = useState<FontId | ''>('');
  const ref = useRef<HTMLDivElement>(null);

  // Close on outside click or Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const toggle = () => {
    // Read the live choice when opening (the inline head script set it before React ran).
    const d = document.documentElement.dataset;
    setTheme((d.theme as Theme) ?? 'ink');
    setFont((d.font as FontId) ?? '');
    setOpen((o) => !o);
  };

  const pickTheme = (t: Theme) => {
    setTheme(t);
    savePrefs({ theme: t });
  };
  const pickFont = (f: FontId) => {
    setFont(f);
    savePrefs({ font: f });
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="w-full text-left px-3 py-2 text-sm text-ink-soft rounded-lg hover:bg-surface-2 transition-colors"
      >
        Appearance
      </button>
      {open && (
        <div
          className={`absolute ${placement === 'up' ? 'bottom-full left-0 mb-2' : 'top-full right-0 mt-2'} w-64 max-w-[80vw] z-50 p-4 bg-surface border border-line rounded-lg shadow-xl space-y-4`}
        >
          <fieldset>
            <legend className="text-xs uppercase tracking-wider text-muted mb-2">Theme</legend>
            <div className="grid grid-cols-3 gap-2">
              {THEMES.map((t) => (
                <label
                  key={t}
                  className={`flex flex-col items-center gap-1 p-2 rounded-lg cursor-pointer border-2 ${
                    theme === t ? 'border-accent' : 'border-transparent'
                  } has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent`}
                >
                  <input type="radio" name="theme" value={t} checked={theme === t} onChange={() => pickTheme(t)} className="sr-only" />
                  <span
                    aria-hidden="true"
                    className="w-full h-10 rounded flex items-center justify-center text-sm"
                    style={{ background: THEME_LABELS[t].swatch, color: THEME_LABELS[t].ink }}
                  >
                    Aa
                  </span>
                  <span className="text-sm text-ink">{THEME_LABELS[t].name}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="text-xs uppercase tracking-wider text-muted mb-2">Font</legend>
            <div className="flex flex-col">
              {FONTS.map((f) => (
                <label
                  key={f.id}
                  className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded cursor-pointer ${
                    font === f.id ? 'bg-surface-2 text-ink' : 'text-ink-soft hover:bg-surface-2'
                  } has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent`}
                >
                  <input type="radio" name="font" value={f.id} checked={font === f.id} onChange={() => pickFont(f.id)} className="sr-only" />
                  <span style={{ fontFamily: `var(--font-${f.id})` }} className="text-base">
                    {f.label}
                  </span>
                  {f.kind === 'hand' && <span className="text-xs text-muted">handwriting</span>}
                </label>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted">Handwriting fonts change your entries, not the menus.</p>
          </fieldset>
        </div>
      )}
    </div>
  );
}
