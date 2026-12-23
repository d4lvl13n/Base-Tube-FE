import { useEffect } from 'react';
import type { VideoPlayerRef } from '../../player/VideoPlayer';
import { isTyping } from '../../shell/keys';
import { isDialogOpen } from '../../ui';

const STEP_SECONDS = 5;

/** The keys people know from other video sites, wherever the focus is on the page: K, M, F and the side arrows. */
export function usePlayerKeys(player: React.RefObject<VideoPlayerRef | null>) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const now = player.current;
      if (!now || event.metaKey || event.ctrlKey || event.altKey || isTyping(event) || isDialogOpen()) return;
      // Inside the player its own controls answer: the arrows of a slider, its own keys.
      if ((event.target as Element | null)?.closest?.('.video-js')) return;
      const jump = (seconds: number) => { now.currentTime(Math.max(0, now.currentTime() + seconds)); };
      const actions: Record<string, () => void> = {
        k: () => { if (now.paused()) now.play().catch(() => undefined); else now.pause(); },
        m: () => { now.muted(!now.muted()); },
        f: () => { if (now.isFullscreen()) now.exitFullscreen(); else now.requestFullscreen(); },
        ArrowLeft: () => jump(-STEP_SECONDS),
        ArrowRight: () => jump(STEP_SECONDS),
      };
      const action = actions[event.key.length === 1 ? event.key.toLowerCase() : event.key];
      // The arrows also move between tabs and choices: there they keep their own job.
      if (!action || (event.key.startsWith('Arrow') && (event.target as Element | null)?.closest?.('[role="tablist"], [role="radiogroup"], input'))) return;
      event.preventDefault();
      action();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [player]);
}
