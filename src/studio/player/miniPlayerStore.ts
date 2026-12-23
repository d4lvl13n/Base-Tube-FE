import { useSyncExternalStore } from 'react';
import { viewSessions } from '../../hooks/viewSession';

/** What the mini player plays, and where it takes over. */
export interface MiniVideo {
  videoId: string;
  title: string;
  src: string;
  poster?: string;
  duration: number;
  /** Seconds. */
  at: number;
  muted: boolean;
  volume: number;
}

let current: MiniVideo | null = null;
/** Where the mini player is now, asked by the page that takes the video back. */
let position: () => number = () => 0;
const listeners = new Set<() => void>();
const set = (next: MiniVideo | null) => { current = next; listeners.forEach((notify) => notify()); };
const subscribe = (notify: () => void) => { listeners.add(notify); return () => { listeners.delete(notify); }; };

/**
 * The video that goes on in a corner once its page is left. The time watched belongs to one
 * visit, whichever player shows it: see `hooks/viewSession`.
 */
export const miniPlayer = {
  open: set,
  /** The mini player says how to read its place. */
  locate: (read: () => number) => { position = read; },
  /** The page of this video is open again: it goes on from here. Another video's page just closes it. */
  takeBack(videoId: string): MiniVideo | null {
    if (!current) return null;
    const taken = current.videoId === videoId ? { ...current, at: position() || current.at } : null;
    if (!taken) viewSessions.dropCarried(current.videoId);
    set(null);
    return taken;
  },
  close() {
    if (!current) return;
    viewSessions.dropCarried(current.videoId);
    set(null);
  },
};

export const useMiniPlayer = () => useSyncExternalStore(subscribe, () => current, () => null);
