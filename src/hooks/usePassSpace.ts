import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { passSpaceApi, passSpaceErrorCode } from '../api/passSpace';
import type { PassSpace } from '../types/passSpace';

export const passSpaceKey = (passId: string) => ['pass-space', passId] as const;

/** What a holder finds in a pass besides the videos themselves: note, files, progress, number. */
export function usePassSpace(passId: string, enabled: boolean) {
  return useQuery<PassSpace>({
    queryKey: passSpaceKey(passId),
    queryFn: () => passSpaceApi.get(passId),
    enabled: enabled && Boolean(passId),
    // The person may have watched further on another device.
    staleTime: 0,
    // A refusal will not change a second later.
    retry: (failures, error) => failures < 1 && passSpaceErrorCode(error) === null,
  });
}

/** Changes what is already known of the space, without asking for it again. */
function useSpaceCache(passId: string) {
  const client = useQueryClient();
  return useMemo(() => {
    const queryKey = passSpaceKey(passId);
    const read = () => client.getQueryData<PassSpace>(queryKey);
    return {
      read,
      change: (next: (space: PassSpace) => PassSpace) => {
        const before = read();
        const after = before && next(before);
        if (after && after !== before) client.setQueryData<PassSpace>(queryKey, after);
      },
      /** The space alone, not the discussion under it; and the tile of the pass in the profile. */
      refresh: () => {
        void client.invalidateQueries({ queryKey, exact: true });
        void client.invalidateQueries({ queryKey: ['purchased-passes'] });
      },
    };
  }, [client, passId]);
}

/** The emails about this pass. The switch moves at once, and goes back if the server refuses. */
export function useSetPassEmails(passId: string) {
  const cache = useSpaceCache(passId);
  const show = (on: boolean) => cache.change((space) => ({ ...space, emails: { on } }));
  return useMutation({
    mutationFn: (on: boolean) => passSpaceApi.setEmails(passId, on),
    onMutate: show,
    onSuccess: ({ on }) => show(on),
    onError: (_error, on) => show(!on),
  });
}

/** Under this, the server starts the video from the beginning again. */
const COUNTS_FROM_SECONDS = 30;
/** The bar moves by steps: a new one for each second would draw the page for nothing. */
const STEP_SECONDS = 5;
/** The last seconds are sent without waiting for an answer: time for the server to write them. */
const WRITTEN_AFTER_MS = 1500;

/** The space once this video was watched up to `position`. The same object when nothing shows. */
export function watchedTo(space: PassSpace, videoId: string, position: number, watched: number): PassSpace {
  const before = space.videos.find(({ id }) => id === videoId)?.progress;
  if (before === undefined || before?.finished) return space;
  const positionSeconds = before?.positionSeconds || watched >= COUNTS_FROM_SECONDS ? Math.floor(position) : 0;
  if (before && Math.abs(before.positionSeconds - positionSeconds) < STEP_SECONDS) return space;
  return { ...space, videos: space.videos.map((video) => (video.id === videoId ? { ...video, isNew: false, progress: { positionSeconds, finished: false } } : video)) };
}

export interface WatchProgress {
  onTime: (videoId: string, position: number, watched: number) => void;
  /** The server wrote what was watched, and says if that completes the video. */
  onSaved: (videoId: string, completed: boolean) => void;
  /** The video is over, or was left. */
  onLeft: () => void;
}

/** Keeps the bars, the checks and "3 of 8 finished" true while the person watches. */
export function useWatchProgress(passId: string): WatchProgress {
  const cache = useSpaceCache(passId);
  return useMemo(() => ({
    onTime: (videoId, position, watched) => cache.change((space) => watchedTo(space, videoId, position, watched)),
    onSaved: (videoId, completed) => {
      if (completed && !cache.read()?.videos.find(({ id }) => id === videoId)?.progress?.finished) cache.refresh();
    },
    onLeft: () => { window.setTimeout(cache.refresh, WRITTEN_AFTER_MS); },
  }), [cache]);
}

/** Asks for the address of a file or a link. Taken once, it is no longer new. */
export function useOpenPassFile(passId: string) {
  const cache = useSpaceCache(passId);
  return useMutation({
    mutationFn: (fileId: string) => passSpaceApi.openFile(passId, fileId),
    onSuccess: (_opened, fileId) => cache.change((space) => ({ ...space, files: space.files.map((file) => (file.id === fileId ? { ...file, isNew: false } : file)) })),
  });
}
