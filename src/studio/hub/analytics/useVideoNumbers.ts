import { useEffect, useMemo } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import type { SortOrder, VideoPeriod, VideoSort } from './address';
import { statistics } from './queries';

export interface VideoNumbersOptions {
  period: VideoPeriod;
  sort: VideoSort;
  order: SortOrder;
  /** Read every page: a search, or one video, can be on any of them. Asked again after each page. */
  readAll?: (videos: ReadonlyArray<{ id: number }>) => boolean;
  enabled?: boolean;
}

/** The statistics of each video of the channel, page after page. */
export function useVideoNumbers(channelId: string, { period, sort, order, readAll, enabled = true }: VideoNumbersOptions) {
  const query = useInfiniteQuery({ ...statistics.videos(channelId, period, sort, order), enabled });
  const { data, hasNextPage, isFetching, isError, isPlaceholderData, fetchNextPage } = query;
  // A video can move to the next page between two requests: it is listed once.
  const videos = useMemo(() => Array.from(new Map(data?.pages.flatMap((page) => page.videos).map((video) => [video.id, video])).values()), [data]);

  const reading = Boolean(enabled && data && !isPlaceholderData && hasNextPage && !isError && readAll?.(videos));
  useEffect(() => {
    if (reading && !isFetching) void fetchNextPage();
    // `data` too: a page can arrive before the wait for it was ever drawn.
  }, [reading, isFetching, data, fetchNextPage]);

  return { ...query, videos, reading, accurateFrom: data?.pages[0]?.watchTimeAccurateFrom };
}
