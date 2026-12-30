import { useEffect, useMemo, useRef } from 'react';
import { passWatchTransport } from '../../../api/pass';
import { PassWatchTracker, type PassPlayerKind, type PassWatchTransport } from '../../../utils/passWatchTracker';

export interface WatchNews {
  /** Where the video is, and how many seconds of it were really watched on this visit. */
  onTime?: (position: number, watched: number) => void;
  /** The server wrote it, and says if that completes the video. */
  onSaved?: (completed: boolean) => void;
  /** The end was reached, or the video was left. */
  onLeft?: () => void;
}

/**
 * Tells the server what was really watched of a video of a pass. One tracker per video and per
 * visit, kept through pauses; watching again after the end starts another. Nothing here can stop
 * the video: a failure is never felt.
 */
export function usePassWatchTracking(passVideoId: string, player: PassPlayerKind, news: WatchNews = {}) {
  const latest = useRef(news);
  latest.current = news;
  const tracker = useRef<PassWatchTracker | null>(null);
  /** The next position is a jump: it was not watched. */
  const jumped = useRef(false);
  useEffect(() => {
    const onPageHide = () => tracker.current?.end('unload');
    const onVisibility = () => { if (document.visibilityState === 'hidden') tracker.current?.flush(); };
    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('visibilitychange', onVisibility);
      if (tracker.current) { tracker.current.end('closed'); latest.current.onLeft?.(); }
      tracker.current = null;
    };
  }, [passVideoId]);

  return useMemo(() => {
    const transport: PassWatchTransport = {
      ...passWatchTransport,
      progress: async (id, body) => {
        const written = await passWatchTransport.progress(id, body) as { completed?: boolean } | undefined;
        latest.current.onSaved?.(written?.completed === true);
        return written;
      },
    };
    return {
      ready: (duration: number) => tracker.current?.setDuration(duration),
      play: (duration: number, position: number) => {
        if (!tracker.current || tracker.current.isEnded()) tracker.current = new PassWatchTracker({ passVideoId, player, transport });
        tracker.current.setDuration(duration);
        // The first thing the server hears is where the video starts: at 0, it would forget where the person was.
        tracker.current.tick(position, true);
        tracker.current.play();
      },
      pause: () => tracker.current?.pause(),
      time: (position: number) => {
        tracker.current?.tick(position, jumped.current);
        // A file says when a jump is over; YouTube does not: it is over at the next second.
        if (player === 'youtube') jumped.current = false;
        if (tracker.current) latest.current.onTime?.(position, tracker.current.getSecondsWatched());
      },
      seeking: () => { jumped.current = true; },
      seeked: (position: number) => { tracker.current?.tick(position, true); jumped.current = false; },
      end: (position: number) => { tracker.current?.tick(position); tracker.current?.end('ended'); latest.current.onLeft?.(); },
    };
  }, [passVideoId, player]);
}
