import { useLayoutEffect, useRef, useState } from 'react';
import { prefersStill } from './inputMode';

/**
 * Where the highlight of a tab list stands: one element that slides under the active
 * item, measured from the item itself. It takes its first place without moving.
 */
export function useIndicator<T extends HTMLElement>(active: string) {
  const list = useRef<T>(null);
  const [style, setStyle] = useState<React.CSSProperties>({ opacity: 0 });
  const placed = useRef(false);
  useLayoutEffect(() => {
    const root = list.current;
    if (!root) return;
    const measure = () => {
      const item = root.querySelector<HTMLElement>('[data-active="true"]');
      if (!item || !item.offsetWidth) { placed.current = false; setStyle({ opacity: 0 }); return; }
      setStyle({
        opacity: 1,
        width: item.offsetWidth,
        height: item.offsetHeight,
        transform: `translate(${item.offsetLeft}px, ${item.offsetTop}px)`,
        transition: placed.current && !prefersStill()
          ? 'transform 220ms var(--st-ease-out), width 220ms var(--st-ease-out)'
          : 'none',
      });
      // From the next frame on it slides: React can run this effect twice before anything is drawn.
      requestAnimationFrame(() => { placed.current = true; });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    // On the next frame: measuring inside the observer would make it report a loop.
    let frame = 0;
    const observer = new ResizeObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure); });
    observer.observe(root);
    root.querySelectorAll<HTMLElement>('[data-active]').forEach((node) => observer.observe(node));
    return () => { cancelAnimationFrame(frame); observer.disconnect(); };
  }, [active]);
  return { list, style };
}
