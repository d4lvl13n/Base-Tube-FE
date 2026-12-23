import { useEffect, useState } from 'react';

/** The second press of the opener's double-click lands outside the new window: it must not close it. */
const DOUBLE_CLICK_MS = 500;

/**
 * Each step of the account window (also one restored after a redirect) starts on its title or its
 * main action, unless another window holds the focus.
 */
export function useGateFocus(open: boolean, step: string | null) {
  const [body, setBody] = useState<HTMLElement | null>(null);
  const window_ = body?.closest<HTMLElement>('[role="dialog"]') ?? null;
  useEffect(() => {
    if (!open || !window_) return;
    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== document.body && !window_.contains(active) && active.closest('[role="dialog"], [aria-modal="true"]')) return;
    window_.querySelector<HTMLElement>('[data-gate-focus]')?.focus({ preventScroll: true });
  }, [open, step, window_]);
  useEffect(() => {
    if (!open) return;
    const opened = Date.now();
    const swallow = (event: Event) => { if (Date.now() - opened < DOUBLE_CLICK_MS) event.stopPropagation(); };
    window.addEventListener('pointerdown', swallow, true);
    return () => window.removeEventListener('pointerdown', swallow, true);
  }, [open]);
  return setBody;
}
