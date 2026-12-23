import { useSyncExternalStore } from 'react';

/** phone: bars at the top and bottom. compact: menu as icons. wide: the full menu. */
export type Viewport = 'phone' | 'compact' | 'wide';

/** The width the styles go by. On a phone, `innerWidth` grows when something sticks out of the page,
 *  so the frame would go from one layout to the other without end. */
const under = (edge: number) => window.matchMedia(`(max-width: ${edge - 0.02}px)`)?.matches ?? window.innerWidth < edge;
const read = (): Viewport => {
  if (typeof window === 'undefined') return 'wide';
  return under(768) ? 'phone' : under(1024) ? 'compact' : 'wide';
};
const subscribe = (notify: () => void) => {
  window.addEventListener('resize', notify);
  return () => window.removeEventListener('resize', notify);
};

export const useViewport = (): Viewport => useSyncExternalStore(subscribe, read, () => 'wide');
