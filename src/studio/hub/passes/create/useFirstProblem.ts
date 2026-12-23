import { useEffect, useRef, useState } from 'react';

/** Moves the focus to the first field with a problem, once its error is on screen. */
export function useFirstProblem<T extends HTMLElement>() {
  const root = useRef<T>(null);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (!tries) return;
    const first = root.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]');
    // A group (the text with formatting, the price grid, a choice) gives it to its first control.
    const target = first?.matches('[data-invalid]') ? first.querySelector<HTMLElement>('input, [contenteditable="true"]') : first;
    target?.focus();
  }, [tries]);
  return { root, showFirst: () => setTries((n) => n + 1) };
}
