import { useEffect, useMemo, useRef } from 'react';
import { keepPreviousData, useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { getChannelVideos, type ChannelVideoQuery } from '../../../api/channel';
import { useVideoProcessing } from '../../../hooks/useVideoProcessing';
import type { Video } from '../../../types/video';
import { hubVideos } from '../../copy/hubVideos';
import { toast } from '../../ui';
import { isPlayable, isUnfinished } from './videoFormat';
import { verdictOf } from './processing';
import type { HubVideo, VideoFilters } from './types';
import { channelVideosKey, dropInactiveChannelVideos, matchesChannelVideoQuery, type ChannelVideoPage, type ChannelVideoPages } from './videoCache';

/** About three screens of videos, then "Show more". */
const PAGE_SIZE = 24;
const FRESH_MS = 5 * 60_000;

/** What the server is asked for these filters. */
function listQuery({ q, visibility, sort }: VideoFilters): ChannelVideoQuery {
  const query: ChannelVideoQuery = { limit: PAGE_SIZE, sort };
  if (q.trim()) query.search = q.trim();
  if (visibility === 'processing') query.status = 'processing';
  else if (visibility !== 'all') query.visibility = visibility;
  return query;
}

/** A video added meanwhile pushes the others down: the last of one page comes again on the next. */
function once(pages: readonly ChannelVideoPage[]): Video[] {
  const seen = new Set<number>();
  return pages.flatMap(({ data }) => data).filter(({ id }) => !seen.has(id) && Boolean(seen.add(id)));
}

/** The videos of a channel for some filters, page after page, with what their processing has come to. */
export function useVideoList(channelId: string, filters: VideoFilters) {
  const client = useQueryClient();
  const { q, visibility, sort } = filters;
  const query = useMemo(() => listQuery({ q, visibility, sort }), [q, visibility, sort]);
  const key = channelVideosKey(channelId, query);
  const list = useInfiniteQuery<ChannelVideoPage, Error, ChannelVideoPages, typeof key, number>({
    queryKey: key,
    queryFn: ({ pageParam, signal }) => getChannelVideos(channelId, pageParam, query, signal),
    initialPageParam: 1,
    getNextPageParam: ({ pagination }) => (pagination.page < pagination.totalPages ? pagination.page + 1 : undefined),
    placeholderData: keepPreviousData,
    staleTime: FRESH_MS,
    // Coming back to the window must not read ten pages again: the news comes from the processing.
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const read = useMemo(() => once(list.data?.pages ?? []), [list.data]);

  // Failed videos too: the reason and the way to retry come with their progress.
  const unfinished = useMemo(() => read.filter(({ status }) => isUnfinished(status)).map(({ id }) => id), [read]);
  const { processingVideos: progress, restart } = useVideoProcessing(unfinished);

  // The progress knows a video is ready before the list does, and the list can still say
  // "processing" when it is read again a moment later: the end it came to stands.
  const videos = useMemo(() => read.flatMap((video): HubVideo[] => {
    const verdict = verdictOf(progress[video.id]);
    if (!verdict || video.status === verdict) return [video];
    const done = { ...video, status: verdict };
    return matchesChannelVideoQuery(done, query) ? [done] : [];
  }), [read, progress, query]);

  const told = useRef(new Set<string>());
  useEffect(() => {
    const news = read.filter(({ id, status }) => {
      const verdict = verdictOf(progress[id]);
      return verdict !== null && verdict !== status && !told.current.has(`${id} ${verdict}`);
    });
    if (news.length === 0) return;
    news.forEach(({ id }) => told.current.add(`${id} ${verdictOf(progress[id])}`));
    // The other lists are wrong about these videos now, "Processing or failed" above all.
    dropInactiveChannelVideos(client, channelId);
    const ready = news.filter(({ id }) => isPlayable(verdictOf(progress[id]) ?? undefined));
    if (ready.length === 1) toast.success(hubVideos.news.ready(ready[0].title || hubVideos.untitled));
    if (ready.length > 1) toast.success(hubVideos.news.severalReady(ready.length));
  }, [read, progress, client, channelId]);

  /** Processing starts over: what it came to before no longer counts. */
  const watchAgain = (id: number) => {
    Array.from(told.current).filter((line) => line.startsWith(`${id} `)).forEach((line) => told.current.delete(line));
    restart([id]);
  };

  const { hasNextPage, isFetching, fetchNextPage, refetch } = list;
  return {
    videos,
    progress,
    watchAgain,
    /** How many the server counts for these filters, not how many are loaded. */
    total: list.data?.pages[0]?.pagination.total ?? 0,
    isLoading: list.isPending,
    isError: list.isError,
    /** The rows are those of the filters before, while the new ones load. */
    isStale: list.isPlaceholderData,
    isFetching,
    isFetchingMore: list.isFetchingNextPage,
    moreFailed: list.isFetchNextPageError,
    hasMore: hasNextPage,
    more: () => { if (hasNextPage && !isFetching) void fetchNextPage(); },
    refetch: () => void refetch(),
  };
}
