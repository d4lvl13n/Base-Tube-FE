import type { QueryClient } from '@tanstack/react-query';
import { deleteVideo, retryVideoProcessing, updateVideo } from '../../../api/video';
import { invalidateChannelAnalytics } from '../../../hooks/useAnalyticsData';
import type { Video } from '../../../types/video';
import type { HubVideo } from './types';
import { dropInactiveChannelVideos, mergeDefined, patchCachedChannelVideos, refetchActiveChannelVideos, removeCachedChannelVideos } from './videoCache';
import { isGone } from './videoErrors';
import { createWriteQueue, WriteTimeoutError } from './writeQueue';

/** One video read on its own: more than its row says, and videos the list has not loaded. */
export const videoKey = (id: number | null) => ['hubVideo', id] as const;

/** A save may carry an image: a slow connection needs longer than for a switch. */
const SAVE_TIMEOUT_MS = 120_000;
/** A browser sends six requests at a time: more would only wait, and be given up as unanswered. */
const AT_ONCE = 6;

/** Only what changed. */
export interface VideoChanges {
  title?: string;
  description?: string;
  thumbnail?: File;
}

interface Flip {
  /** A row left the list on screen, or must come back to it. */
  moved: boolean;
  /** No newer choice was made for this video since. */
  isLast: () => boolean;
  failure?: unknown;
}

const refused = (message: string | undefined) => new Error(message || '');

/**
 * Every change to the videos of one channel. The screen changes first and the server is told next,
 * one change at a time per video. Nothing here talks to the creator: the caller does.
 */
export function createVideoWrites(client: QueryClient, channelId: string) {
  const { enqueue } = createWriteQueue();
  /** Who asked last for the visibility of each video: an older answer must not undo a newer choice. */
  const turns = new Map<number, number>();

  const patch = (id: number, change: (video: Video) => Video): boolean => {
    client.setQueryData<Video>(videoKey(id), (video) => (video ? change(video) : video));
    return patchCachedChannelVideos(client, channelId, new Set([id]), change);
  };
  const showVisibility = (id: number, isPublic: boolean) =>
    patch(id, (video) => (video.is_public === isPublic ? video : { ...video, is_public: isPublic }));

  /** The open video is read again: a reading begun before the change would show what was there before. */
  const readAgain = async (id: number) => {
    await client.cancelQueries({ queryKey: videoKey(id) });
    void client.invalidateQueries({ queryKey: videoKey(id) });
  };

  /** After a change: other lists are forgotten, the one on screen is read again when a row left or must come back. */
  const settle = (moved: boolean) => {
    dropInactiveChannelVideos(client, channelId);
    if (moved) refetchActiveChannelVideos(client, channelId);
    void invalidateChannelAnalytics(client, channelId);
  };

  /** Never rejects. The caller settles, once for all the videos it changed. */
  const setPublic = async ({ id, is_public: before }: HubVideo, next: boolean): Promise<Flip> => {
    const turn = (turns.get(id) ?? 0) + 1;
    turns.set(id, turn);
    const isLast = () => turns.get(id) === turn;
    if (before === next) return { moved: false, isLast };
    const moved = showVisibility(id, next);
    try {
      const form = new FormData();
      form.append('is_public', String(next));
      const result = await enqueue(id, (signal) => updateVideo(String(id), form, signal));
      if (!result.success) throw refused(result.message);
      if (isLast()) void readAgain(id);
      return { moved, isLast };
    } catch (failure) {
      const back = isLast() && showVisibility(id, before);
      if (isLast()) void readAgain(id);
      // Without an answer nobody knows which one the server kept: the list is read again.
      return { moved: moved || back || failure instanceof WriteTimeoutError, isLast, failure: failure ?? refused('') };
    }
  };

  const save = async ({ id }: HubVideo, changes: VideoChanges): Promise<void> => {
    const form = new FormData();
    if (changes.title !== undefined) form.append('title', changes.title);
    if (changes.description !== undefined) form.append('description', changes.description);
    if (changes.thumbnail) form.append('thumbnail', changes.thumbnail);
    const result = await enqueue(id, (signal) => updateVideo(String(id), form, signal), SAVE_TIMEOUT_MS);
    if (!result.success) throw refused(result.message);
    // Not the visibility: a switch pressed during the save knows better.
    const { title, description, updatedAt } = result.data ?? {};
    const moved = patch(id, (video) => mergeDefined(video, { title, description, updatedAt }));
    // The answer does not hold the address of the new image: the list is read again for it.
    void readAgain(id);
    settle(moved || Boolean(changes.thumbnail));
  };

  /** The ids that are still there. */
  const remove = async (ids: readonly number[]): Promise<number[]> => {
    const left: number[] = [];
    await inTurn(ids, async (id) => {
      try {
        const result = await enqueue(id, (signal) => deleteVideo(String(id), signal));
        if (!result.success) left.push(id);
      } catch (failure) {
        if (!isGone(failure)) left.push(id);
      }
    });
    const gone = ids.filter((id) => !left.includes(id));
    if (gone.length > 0) removeCachedChannelVideos(client, channelId, new Set(gone));
    settle(true);
    return left;
  };

  const retry = async (id: number): Promise<void> => {
    const result = await retryVideoProcessing(id);
    if (!result.success) throw refused(result.message);
    settle(patch(id, (video) => ({ ...video, status: 'pending' })));
  };

  return { setPublic, save, remove, retry, settle };
}

/** Runs `work` on every item, a few at the same time. */
export async function inTurn<T>(items: readonly T[], work: (item: T) => Promise<unknown>): Promise<void> {
  const waiting = [...items];
  const line = async () => {
    for (let item = waiting.shift(); item !== undefined; item = waiting.shift()) await work(item);
  };
  await Promise.all(Array.from({ length: Math.min(AT_ONCE, items.length) }, line));
}
