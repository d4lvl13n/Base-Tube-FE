import { useCallback, useMemo, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { thumbnailApi } from '../../../api/thumbnail';
import { useAIThumbnailInfiniteGallery } from '../../../hooks/useAIthumbnail';
import type { ThumbnailGalleryParams } from '../../../types/thumbnail';

export type GalleryUse = 'all' | 'used' | 'unused';
export type GalleryOrder = 'newest' | 'oldest' | 'downloads';
export interface GalleryFilter { search: string; use: GalleryUse; order: GalleryOrder }

const PAGE = 24;
const ORDERS: Record<GalleryOrder, Pick<ThumbnailGalleryParams, 'sort' | 'order'>> = {
  newest: { sort: 'created_at', order: 'desc' },
  oldest: { sort: 'created_at', order: 'asc' },
  downloads: { sort: 'download_count', order: 'desc' },
};

/** The public thumbnails that match, page after page. */
export function useGallery({ search, use, order }: GalleryFilter) {
  const params = useMemo<ThumbnailGalleryParams>(() => ({
    limit: PAGE,
    search: search.trim() || undefined,
    used: use === 'all' ? undefined : use === 'used',
    ...ORDERS[order],
  }), [search, use, order]);
  const { thumbnails: found, hasMore, isLoading, isError, isFetching, isFetchingNextPage, fetchNextPage, refetch } = useAIThumbnailInfiniteGallery(params);

  // What is shown stays while the answer to another search is on its way.
  const shown = useRef(found);
  if (!isLoading) shown.current = found;
  const thumbnails = shown.current;

  const renewed = useRef(new Set<string>());
  /** The address of an image stopped working: ask for new ones, once per image. */
  const renew = useCallback((id: string) => {
    if (renewed.current.has(id)) return;
    renewed.current.add(id);
    void refetch({ cancelRefetch: false });
  }, [refetch]);
  const more = useCallback(() => void (hasMore ? fetchNextPage() : refetch()), [hasMore, fetchNextPage, refetch]);

  return { thumbnails, hasMore, isLoading, isError, isFetching, isFetchingNextPage, more, refetch, renew };
}

/** One thumbnail, for an address that names it, with what only its own page tells: who made it, and for which video. */
export function useThumbnail(id: string | null) {
  return useQuery({
    queryKey: ['thumbnailGallery', 'one', id],
    queryFn: () => thumbnailApi.getThumbnailById(encodeURIComponent(id!)),
    enabled: id !== null,
    retry: false,
    staleTime: 5 * 60_000,
  });
}
