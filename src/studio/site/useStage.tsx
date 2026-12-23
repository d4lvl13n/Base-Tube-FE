import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';

const TALL = '(max-aspect-ratio: 6/5)';
const query = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(TALL) : null);
const subscribe = (notify: () => void) => {
  const media = query();
  media?.addEventListener?.('change', notify);
  return () => media?.removeEventListener?.('change', notify);
};

/** The window is taller than a video: the words go under the picture, not over it. */
export const useTallWindow = (): boolean => useSyncExternalStore(subscribe, () => query()?.matches ?? false, () => false);

/** From this much of the stage hidden, the video being watched moves to the corner. */
const DOCK_FROM = 0.55;

/**
 * How far the other videos have risen over the stage. The dimming follows the finger, so it is
 * written on the element itself; `covered` changes once, when the stage is mostly hidden.
 */
export function useRise(stage: React.RefObject<HTMLElement>, rise: React.RefObject<HTMLElement>) {
  const [covered, setCovered] = useState(false);
  const last = useRef(false);
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      if (!stage.current || !rise.current) return;
      const { top, height } = stage.current.getBoundingClientRect();
      const hidden = height ? Math.min(1, Math.max(0, (top + height - rise.current.getBoundingClientRect().top) / height)) : 0;
      stage.current.style.setProperty('--covered', String(Math.round(hidden * 100) / 100));
      const next = hidden > DOCK_FROM;
      if (next !== last.current) { last.current = next; setCovered(next); }
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(measure); };
    // A computer scrolls the page's own surface, a phone the window: both pass here.
    window.addEventListener('scroll', onScroll, { capture: true, passive: true });
    window.addEventListener('resize', onScroll);
    measure();
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', onScroll, { capture: true }); window.removeEventListener('resize', onScroll); };
  }, [stage, rise]);
  return covered;
}

/** The stage goes dark as the sheet rises over it: `useRise` says how far. */
export const StageDim = () => <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 bg-black opacity-[calc(var(--covered,0)*0.75)]" />;
