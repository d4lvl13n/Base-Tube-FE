import { useSyncExternalStore } from 'react';

/** From this width, the list of drafts stays beside the open one. Under it, one takes the page at a time. */
const BESIDE = 1280;

const subscribe = (notify: () => void) => {
  window.addEventListener('resize', notify);
  return () => window.removeEventListener('resize', notify);
};
export const useSideBySide = () => useSyncExternalStore(subscribe, () => window.innerWidth >= BESIDE);
