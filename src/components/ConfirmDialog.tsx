'use client';

import { useEffect, useId, useRef, useState } from 'react';

type Request = { message: string; action: string; resolve: (ok: boolean) => void };

/**
 * Styled replacement for window.confirm(). `ask` resolves true on confirm, false on Cancel, Esc or a backdrop click.
 * Render `dialog` once. It is a native <dialog>, so focus is trapped and it sits above other modals.
 */
export function useConfirm(): [(message: string, action?: string) => Promise<boolean>, React.ReactNode] {
  const [request, setRequest] = useState<Request | null>(null);

  const ask = (message: string, action = 'Delete') =>
    new Promise<boolean>((resolve) => setRequest({ message, action, resolve }));

  const close = (ok: boolean) => {
    request?.resolve(ok);
    setRequest(null);
  };

  return [ask, request && <ConfirmDialog message={request.message} action={request.action} onClose={close} />];
}

function ConfirmDialog({ message, action, onClose }: { message: string; action: string; onClose: (ok: boolean) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault(); // Esc: let React unmount it instead of the browser closing it
        onClose(false);
      }}
      // Only the backdrop: the content below is a separate element covering the whole box.
      onClick={(e) => e.target === e.currentTarget && onClose(false)}
      className="m-auto w-[min(24rem,calc(100%-2rem))] rounded-lg border border-line bg-surface text-ink backdrop:bg-black/50"
    >
      <div className="p-6 space-y-6">
        <p id={id}>{message}</p>
        <div className="flex justify-end gap-3">
          <button
            type="button"
            autoFocus
            onClick={() => onClose(false)}
            className="px-4 py-2 bg-surface-2 text-ink-soft rounded-lg hover:bg-surface-3 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onClose(true)}
            className="px-4 py-2 bg-accent text-on-accent rounded-lg hover:bg-accent-strong transition-colors"
          >
            {action}
          </button>
        </div>
      </div>
    </dialog>
  );
}
