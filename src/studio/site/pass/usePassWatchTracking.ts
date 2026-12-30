import { useEffect, useMemo, useRef } from 'react';
import { passWatchTransport } from '../../../api/pass';
import { PassWatchTracker, type PassPlayerKind } from '../../../utils/passWatchTracker';

/**
 * Tells the server what was really watched of a video of a pass. One tracker per video and per
 * visit, kept through pauses; watching again after the end starts another. Nothing here can stop
 * the video: a failure is never felt.
 */
export function usePassWatchTracking(passVideoId: string, player: PassPlayerKind) {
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
      tracker.current?.end('closed');
      tracker.current = null;
    };
  }, [passVideoId]);

  return useMemo(() => ({
    ready: (duration: number) => tracker.current?.setDuration(duration),
    play: (duration: number) => {
      if (!tracker.current || tracker.current.isEnded()) tracker.current = new PassWatchTracker({ passVideoId, player, transport: passWatchTransport });
      tracker.current.setDuration(duration);
      tracker.current.play();
    },
    pause: () => tracker.current?.pause(),
    time: (position: number) => {
      tracker.current?.tick(position, jumped.current);
      // A file says when a jump is over; YouTube does not: it is over at the next second.
      if (player === 'youtube') jumped.current = false;
    },
    seeking: () => { jumped.current = true; },
    seeked: (position: number) => { tracker.current?.tick(position, true); jumped.current = false; },
    end: (position: number) => { tracker.current?.tick(position); tracker.current?.end('ended'); },
  }), [passVideoId, player]);
}
