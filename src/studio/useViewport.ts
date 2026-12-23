import { useSyncExternalStore } from 'react';

/** phone: bars at the top and bottom. compact: menu as icons. wide: the full menu. */
export type Viewport = 'phone' | 'compact' | 'wide';

const read = (): Viewport => {
  if (typeof window === 'undefined') return 'wide';
  return window.innerWidth < 768 ? 'phone' : window.innerWidth < 1024 ? 'compact' : 'wide';
};
const subscribe = (notify: () => void) => {
  window.addEventListener('resize', notify);
  return () => window.removeEventListener('resize', notify);
};

export const useViewport = (): Viewport => useSyncExternalStore(subscribe, read, () => 'wide');
