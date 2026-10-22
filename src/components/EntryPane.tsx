'use client';

import { useEffect, useRef, useState } from 'react';
import { displayTitle, type Entry, type EntryCategory } from '@/lib/entry-display';

export type PaneCategory = EntryCategory;

interface EntryPaneProps {
  /** null = a new, not yet saved draft. */
  entry: Entry | null;
  categories: PaneCategory[];
  /** Category a new draft starts in (the one selected in the sidebar). */
  draftCategoryId: string | null;
  isAdmin: boolean;
  position: string;
  canNewer: boolean;
  canOlder: boolean;
  onNewer: () => void;
  onOlder: () => void;
  onClose: () => void;
  onSaved: (entry: Entry, created: boolean) => void;
  onDelete: (id: string) => void;
  onDirtyChange: (dirty: boolean) => void;
}

type Values = { title: string; content: string; date: string };
type Status = { kind: 'idle' | 'saving' | 'saved' | 'error' | 'hint'; text?: string };

const SAVE_DELAY_MS = 1000;
const SWIPE_MIN_PX = 70;

// <input type="datetime-local"> wants local time as "YYYY-MM-DDTHH:mm".
const toLocalInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
const same = (a: Values, b: Values) => a.title === b.title && a.content === b.content && a.date === b.date;

/**
 * One entry, read and written in place. Admins edit title, text and date directly; changes autosave
 * 1s after typing stops and immediately when the pane closes, switches entry or the tab is hidden.
 * Viewers and locked categories get the same view read-only. Mount with a fresh `key` per opened entry.
 */
export default function EntryPane(props: EntryPaneProps) {
  const { entry, categories, isAdmin } = props;
  const [initial] = useState<Values>(() => ({
    title: entry?.title ?? '',
    content: entry?.content ?? '',
    date: toLocalInput(entry ? new Date(entry.createdAt) : new Date()),
  }));
  const [values, setValues] = useState(initial);
  // visibility null = follow the draft's category (a shared category shares new entries).
  const [draft, setDraft] = useState({ categoryId: props.draftCategoryId, visibility: null as 'PRIVATE' | 'SHARED' | null });
  const [status, setStatus] = useState<Status>({ kind: 'idle' });

  // Refs so saves fired from timers/cleanup always see the newest values and props.
  const saved = useRef(initial); // what the server has
  const latest = useRef(initial); // what is on screen
  const idRef = useRef(entry?.id ?? null);
  const draftRef = useRef(draft);
  const propsRef = useRef(props);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const inFlight = useRef(false);
  const saveRef = useRef<(keepalive?: boolean) => Promise<void>>(async () => {});

  useEffect(() => {
    propsRef.current = props;
    draftRef.current = draft;
  });

  const category = entry ? entry.category ?? null : categories.find((c) => c.id === draft.categoryId) ?? null;
  const canEdit = isAdmin && (!entry || entry.category?.allowEdit !== false);
  const canDelete = isAdmin && entry !== null && entry.category?.allowDelete !== false;
  const numberedOnly = category?.titleStyle === 'AUTO_NUMBER';

  const save = async (keepalive = false) => {
    clearTimeout(timer.current);
    const v = latest.current;
    if (same(v, saved.current)) return;
    const id = idRef.current;
    const p = propsRef.current;
    const d = draftRef.current;
    if (!id) {
      if (!v.content.trim()) return; // an empty draft is never saved
      const style = p.categories.find((c) => c.id === d.categoryId)?.titleStyle;
      if (!v.title.trim() && style !== 'AUTO_NUMBER') {
        setStatus({ kind: 'hint', text: 'Add a title to save' });
        return;
      }
    }
    // One request at a time, so a slow first save can't create the entry twice.
    if (inFlight.current && !keepalive) {
      timer.current = setTimeout(() => saveRef.current(), 300);
      return;
    }

    const s = saved.current;
    const changedDate = v.date !== s.date ? { createdAt: new Date(v.date).toISOString() } : {};
    const body = id
      ? { ...(v.title !== s.title && { title: v.title }), ...(v.content !== s.content && { content: v.content }), ...changedDate }
      : { title: v.title, content: v.content, categoryId: d.categoryId, visibility: d.visibility ?? undefined, ...changedDate };

    inFlight.current = true;
    setStatus({ kind: 'saving' });
    try {
      const res = await fetch(id ? `/api/entries/${id}` : '/api/entries', {
        method: id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        keepalive,
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({ kind: 'error', text: data.error ?? "Couldn't save" });
        return;
      }
      saved.current = v;
      idRef.current = data.id;
      p.onSaved(data, !id);
      const stillDirty = !same(latest.current, v);
      p.onDirtyChange(stillDirty);
      setStatus({ kind: stillDirty ? 'saving' : 'saved' });
      if (stillDirty) timer.current = setTimeout(() => saveRef.current(), SAVE_DELAY_MS);
    } catch {
      setStatus({ kind: 'error', text: "Couldn't save" });
    } finally {
      inFlight.current = false;
    }
  };

  useEffect(() => {
    saveRef.current = save;
  });

  // Save at once when the pane goes away (switching entry, closing) or the tab is hidden; warn on page leave.
  useEffect(() => {
    const onHide = () => document.visibilityState === 'hidden' && saveRef.current(true);
    const onLeave = (e: BeforeUnloadEvent) => {
      if (!same(latest.current, saved.current)) e.preventDefault();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('beforeunload', onLeave);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('beforeunload', onLeave);
      saveRef.current(true);
    };
  }, []);

  const change = (field: keyof Values, value: string) => {
    const next = { ...latest.current, [field]: value };
    latest.current = next;
    setValues(next);
    props.onDirtyChange(!same(next, saved.current));
    setStatus({ kind: 'idle' });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => saveRef.current(), SAVE_DELAY_MS);
  };

  // Toggles and the category picker save straight away (drafts just remember them).
  const patchNow = async (patch: Record<string, unknown>) => {
    if (!entry) {
      setDraft((d) => ({ ...d, ...patch }));
      return;
    }
    setStatus({ kind: 'saving' });
    try {
      const res = await fetch(`/api/entries/${entry.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) return setStatus({ kind: 'error', text: data.error ?? "Couldn't save" });
      props.onSaved(data, false);
      setStatus({ kind: 'saved' });
    } catch {
      setStatus({ kind: 'error', text: "Couldn't save" });
    }
  };

  // Touch screens: swipe left = Older, right = Newer, like the buttons below. Only clearly horizontal swipes count, so
  // scrolling never switches entries; switching saves pending text like any other switch (unmount).
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    const pickers = (e.target as Element).closest('input, select'); // date/category pickers
    swipeStart.current = entry && e.touches.length === 1 && !pickers ? { x: t.clientX, y: t.clientY } : null;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) < 2 * Math.abs(dy)) return;
    if (dx < 0 && props.canOlder) props.onOlder();
    if (dx > 0 && props.canNewer) props.onNewer();
  };

  const visibility = entry?.visibility ?? draft.visibility ?? (category?.shared ? 'SHARED' : 'PRIVATE');
  const showDate = category?.showDate !== false;
  const shownTitle = entry ? displayTitle({ ...entry, title: values.title }) : numberedOnly ? 'New numbered entry' : '';
  const statusText =
    status.kind === 'saving' ? 'Saving…' : status.kind === 'saved' ? 'Saved' : status.kind === 'idle' ? '' : status.text;
  const chip = 'px-3 py-1.5 rounded-lg text-sm transition-colors';

  return (
    <div className="flex flex-col min-h-0 h-full">
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-line">
        <button type="button" onClick={props.onClose} className={`${chip} text-ink-soft hover:bg-surface-2`}>
          <span className="md:hidden">← Back</span>
          <span className="hidden md:inline">Close</span>
        </button>
        <span className="text-xs text-muted" aria-live="polite">
          {statusText}
          {status.kind === 'error' && (
            <button type="button" onClick={() => saveRef.current()} className="ml-2 underline text-accent-strong">
              Retry
            </button>
          )}
        </span>
        <span className="text-xs text-muted">{props.position}</span>
      </div>

      <article className="flex-1 overflow-y-auto page-fade" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <div className="max-w-2xl mx-auto px-5 sm:px-8 py-8 flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {canEdit ? (
              <label className="flex items-center gap-2 text-muted">
                <span className="sr-only">Date</span>
                <input
                  type="datetime-local"
                  value={values.date}
                  max={toLocalInput(new Date())}
                  onChange={(e) => e.target.value && change('date', e.target.value)}
                  className="bg-transparent text-muted rounded-lg px-2 py-1 hover:bg-surface-2 focus:outline-none focus:ring-1 focus:ring-accent"
                />
              </label>
            ) : (
              showDate && entry && (
                <time dateTime={entry.createdAt} className="text-muted">
                  {new Date(entry.createdAt).toLocaleDateString('en-US', { dateStyle: 'full' })}
                </time>
              )
            )}

            {isAdmin && canEdit ? (
              <label>
                <span className="sr-only">Category</span>
                <select
                  value={(entry ? entry.category?.id : draft.categoryId) ?? ''}
                  onChange={(e) => patchNow({ categoryId: e.target.value || null })}
                  className="bg-surface-2 text-ink-soft rounded-lg px-2 py-1 focus:outline-none focus:ring-1 focus:ring-accent"
                >
                  <option value="">No category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.icon ? `${c.icon} ` : ''}
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              category && (
                <span className="px-2 py-1 rounded-lg bg-accent/15 text-accent-strong">
                  {category.icon && <span className="mr-1">{category.icon}</span>}
                  {category.name}
                </span>
              )
            )}

            {isAdmin && (
              <button
                type="button"
                onClick={() => patchNow({ visibility: visibility === 'SHARED' ? 'PRIVATE' : 'SHARED' })}
                aria-pressed={visibility === 'SHARED'}
                className={`${chip} ${visibility === 'SHARED' ? 'bg-ok/15 text-ok' : 'bg-surface-2 text-ink-soft'}`}
              >
                {visibility === 'SHARED' ? 'Shared' : 'Private'}
              </button>
            )}
            {isAdmin && entry && (
              <button
                type="button"
                onClick={() => patchNow({ completed: !entry.completed })}
                aria-pressed={entry.completed}
                className={`${chip} ${entry.completed ? 'bg-ok/15 text-ok' : 'bg-surface-2 text-ink-soft'}`}
              >
                {entry.completed ? '✓ Done' : 'Mark done'}
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={() => props.onDelete(entry.id)}
                className={`${chip} ml-auto text-accent-strong hover:bg-accent/15`}
              >
                Delete
              </button>
            )}
          </div>

          {canEdit && !numberedOnly ? (
            <label>
              <span className="sr-only">Title</span>
              <input
                value={values.title}
                onChange={(e) => change('title', e.target.value)}
                placeholder="Title"
                autoFocus={!entry}
                className="w-full bg-transparent font-writing text-[calc(1.875rem*var(--writing-scale))] font-semibold text-ink placeholder-muted focus:outline-none"
              />
            </label>
          ) : (
            <h1 className="font-writing text-[calc(1.875rem*var(--writing-scale))] font-semibold text-ink">{shownTitle}</h1>
          )}

          {canEdit ? (
            <label>
              <span className="sr-only">Entry</span>
              <textarea
                value={values.content}
                onChange={(e) => change('content', e.target.value)}
                placeholder="Write…"
                autoFocus={!entry && numberedOnly}
                className="w-full min-h-[50vh] [field-sizing:content] resize-none bg-transparent font-writing text-[calc(1.0625rem*var(--writing-scale))] leading-relaxed text-ink-soft placeholder-muted focus:outline-none"
              />
            </label>
          ) : (
            <p className="font-writing text-[calc(1.0625rem*var(--writing-scale))] leading-relaxed text-ink-soft whitespace-pre-wrap">
              {values.content}
            </p>
          )}
        </div>
      </article>

      {entry && (
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-t border-line">
          <button type="button" onClick={props.onNewer} disabled={!props.canNewer} className={`${chip} text-ink-soft hover:bg-surface-2 disabled:opacity-40`}>
            ← Newer
          </button>
          <button type="button" onClick={props.onOlder} disabled={!props.canOlder} className={`${chip} text-ink-soft hover:bg-surface-2 disabled:opacity-40`}>
            Older →
          </button>
        </div>
      )}
    </div>
  );
}
