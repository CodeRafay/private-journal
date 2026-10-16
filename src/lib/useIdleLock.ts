'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { logout } from '@/lib/auth';

export const IDLE_LOCK_MINUTES = 15;

const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'] as const;

/**
 * Locks the journal (logout + back to the PIN screen) after IDLE_LOCK_MINUTES without input.
 * Uses wall-clock time, so a sleeping laptop or a background tab counts as idle.
 * Pass enabled=false while unsaved input is on screen (e.g. the entry form) so nothing is lost.
 */
export function useIdleLock(enabled = true) {
  const router = useRouter();

  useEffect(() => {
    if (!enabled) return;
    let last = Date.now();
    let locking = false;

    const touch = () => {
      last = Date.now();
    };
    const check = () => {
      if (locking || Date.now() - last < IDLE_LOCK_MINUTES * 60_000) return;
      locking = true;
      logout()
        .catch(() => {}) // still leave the page; the 1-hour session expiry covers a failed logout
        .finally(() => router.push('/login'));
    };

    // capture: scroll events from inner scroll areas don't bubble to window
    for (const e of ACTIVITY_EVENTS) window.addEventListener(e, touch, { capture: true, passive: true });
    document.addEventListener('visibilitychange', check);
    const timer = setInterval(check, 15_000);
    return () => {
      for (const e of ACTIVITY_EVENTS) window.removeEventListener(e, touch, { capture: true });
      document.removeEventListener('visibilitychange', check);
      clearInterval(timer);
    };
  }, [enabled, router]);
}
