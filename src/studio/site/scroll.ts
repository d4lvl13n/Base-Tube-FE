import { useEffect, useRef } from 'react';

/** A computer scrolls the page's own surface, a phone the window. */
const surface = () => document.getElementById('studio-main');

export function toTop(behavior: ScrollBehavior = 'auto') {
  surface()?.scrollTo?.({ top: 0, behavior });
  window.scrollTo({ top: 0, behavior });
}

/** Back to where `start` begins, for a person who is already further down. */
export function backTo(start: HTMLElement | null) {
  if (start && start.getBoundingClientRect().top < 0) start.scrollIntoView({ block: 'start' });
}

/** Runs `onNear` when `mark` comes within a window's height of being seen: what follows is there before the person. */
export function useNear(mark: React.RefObject<HTMLElement>, onNear: () => void, enabled: boolean) {
  const latest = useRef(onNear);
  latest.current = onNear;
  useEffect(() => {
    if (!enabled || !mark.current || typeof IntersectionObserver === 'undefined') return;
    const main = surface();
    const root = main && getComputedStyle(main).overflowY === 'auto' ? main : null;
    const observer = new IntersectionObserver((entries) => { if (entries.some(({ isIntersecting }) => isIntersecting)) latest.current(); }, { root, rootMargin: '0px 0px 100% 0px' });
    observer.observe(mark.current);
    return () => observer.disconnect();
  }, [mark, enabled]);
}
