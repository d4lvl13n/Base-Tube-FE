import type { InfiniteData, QueryClient } from '@tanstack/react-query';
import type { ChannelVideoQuery } from '../../../api/channel';
import type { Video } from '../../../types/video';
import { descriptionToPlainText } from '../../../utils/descriptionText';
import { isUnfinished } from './videoFormat';

/**
 * The lists of a channel's videos kept in the browser, one per filter. A change edits them in
 * place, so only the row that changed is drawn again; what cannot be known here is read again.
 */
export interface ChannelVideoPage {
  data: Video[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}

export type ChannelVideoPages = InfiniteData<ChannelVideoPage, number>;

export const CHANNEL_VIDEOS_KEY = 'channelVideos';

export const channelVideosKey = (channelId: string, query: ChannelVideoQuery) => [CHANNEL_VIDEOS_KEY, channelId, query] as const;

/**
 * Does this video still belong in the list read with this filter? The same rules as the server.
 * It may keep a row that a search would drop, but it is never wrong about the visibility and the
 * status: those change from this page.
 */
export function matchesChannelVideoQuery(video: Video, query: ChannelVideoQuery): boolean {
  if (query.visibility === 'public' && !video.is_public) return false;
  if (query.visibility === 'private' && video.is_public) return false;
  if (query.status === 'processing' && !isUnfinished(video.status)) return false;

  const search = query.search?.trim().toLowerCase();
  if (!search) return true;
  return (video.title ?? '').toLowerCase().includes(search) || descriptionToPlainText(video.description).toLowerCase().includes(search);
}

/**
 * Edits one list. `apply` returns the same video (untouched), a new one, or `null` (it leaves the
 * list). Pages and videos nothing happened to stay the same objects, so their rows are not drawn again.
 */
function rewriteList(old: ChannelVideoPages, apply: (video: Video) => Video | null): { next: ChannelVideoPages; removed: number } {
  let removed = 0;
  let changed = false;

  const pages = old.pages.map((page) => {
    let pageChanged = false;
    const data: Video[] = [];
    for (const video of page.data) {
      const result = apply(video);
      if (result !== video) pageChanged = true;
      if (result === null) removed += 1;
      else data.push(result);
    }
    if (!pageChanged) return page;
    changed = true;
    return { ...page, data };
  });

  if (!changed) return { next: old, removed: 0 };
  if (removed === 0) return { next: { ...old, pages }, removed: 0 };

  // Every page carries the count of the whole list.
  const counted = pages.map((page) => {
    const total = Math.max(0, page.pagination.total - removed);
    const { limit } = page.pagination;
    return { ...page, pagination: { ...page.pagination, total, totalPages: limit > 0 ? Math.ceil(total / limit) : 0 } };
  });
  return { next: { ...old, pages: counted }, removed };
}

/** Every list kept for one channel, with the filter it was read with. */
function channelLists(client: QueryClient, channelId: string) {
  return client.getQueryCache().findAll({ queryKey: [CHANNEL_VIDEOS_KEY, channelId] }).map((query) => ({
    key: query.queryKey,
    filter: (query.queryKey[2] ?? {}) as ChannelVideoQuery,
    data: query.state.data as ChannelVideoPages | undefined,
  }));
}

/**
 * Edits some videos in every list that holds them. True when one of them left a list: the pages
 * after it have moved, so the list on screen must be read again.
 */
export function patchCachedChannelVideos(client: QueryClient, channelId: string, ids: ReadonlySet<number>, patch: (video: Video) => Video): boolean {
  let moved = false;
  for (const list of channelLists(client, channelId)) {
    if (!list.data) continue;
    const { next, removed } = rewriteList(list.data, (video) => {
      if (!ids.has(video.id)) return video;
      const updated = patch(video);
      return matchesChannelVideoQuery(updated, list.filter) ? updated : null;
    });
    if (next !== list.data) client.setQueryData(list.key, next);
    if (removed > 0) moved = true;
  }
  return moved;
}

/** Takes deleted videos out of every list and corrects the counts. */
export function removeCachedChannelVideos(client: QueryClient, channelId: string, ids: ReadonlySet<number>): void {
  for (const list of channelLists(client, channelId)) {
    if (!list.data) continue;
    const { next } = rewriteList(list.data, (video) => (ids.has(video.id) ? null : video));
    if (next !== list.data) client.setQueryData(list.key, next);
  }
}

/**
 * Forgets the lists that are not on screen. An edit can only change rows a list already holds: a
 * video just made public is missing from the "Public" list read earlier, and only the server knows
 * its place in it. The next visit asks.
 */
export function dropInactiveChannelVideos(client: QueryClient, channelId: string): void {
  client.removeQueries({ queryKey: [CHANNEL_VIDEOS_KEY, channelId], type: 'inactive' });
}

/**
 * Reads the list on screen again. Needed once a row has left it: pages are counted from the start,
 * so without this "Show more" would skip a video.
 */
export function refetchActiveChannelVideos(client: QueryClient, channelId: string): void {
  void client.refetchQueries({ queryKey: [CHANNEL_VIDEOS_KEY, channelId], type: 'active' });
}

/** The video with every field of `patch` that has a value. */
export function mergeDefined(video: Video, patch: Partial<Video>): Video {
  const merged: Record<string, unknown> = { ...video };
  for (const [field, value] of Object.entries(patch)) {
    if (value !== undefined) merged[field] = value;
  }
  return merged as unknown as Video;
}
