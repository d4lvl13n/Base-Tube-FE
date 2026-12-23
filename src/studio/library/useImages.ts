import { useCallback, useEffect, useMemo, useRef } from 'react';
import { type InfiniteData, useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../../api/index';
import { useStudioAccount } from '../../hooks/useStudioAccount';
import type { ImageId, LibraryImage } from './images';

const PATH = '/api/v1/users/me/thumbnails';
const PAGE = 20;
/** The most the server gives at once: a search reads the rest of the library with fewer calls. */
const LARGE_PAGE = 100;

interface ImagePage { images: LibraryImage[]; hasMore: boolean }
type ImagePages = InfiniteData<ImagePage, number>;

/**
 * The account's saved images, newest first, read again on every visit. `everything` keeps
 * reading until the last page, for a search or a filter that must not miss an image.
 */
export function useImages(everything: boolean) {
  const account = useStudioAccount();
  const client = useQueryClient();
  const key = useMemo(() => ['thumbnail-studio', account, 'gallery'], [account]);
  const limit = useRef(PAGE);
  limit.current = everything ? LARGE_PAGE : PAGE;
  const query = useInfiniteQuery({
    queryKey: key,
    queryFn: async ({ pageParam }): Promise<ImagePage> => {
      const { data } = await api.get(`${PATH}?compositions=true&limit=${pageParam ? limit.current : PAGE}&offset=${pageParam}`);
      const images: LibraryImage[] = data?.data?.thumbnails ?? [];
      return { images, hasMore: Boolean(data?.data?.pagination?.hasMore) };
    },
    initialPageParam: 0,
    // Counted from what is held, so a deleted image does not hide the next one.
    getNextPageParam: (last, pages) => (last.hasMore ? pages.reduce((count, page) => count + page.images.length, 0) : undefined),
    refetchOnMount: 'always',
    retry: 1,
  });
  const { data, hasNextPage, isFetching, isFetchNextPageError, fetchNextPage, refetch } = query;

  useEffect(() => {
    if (everything && hasNextPage && !isFetching && !isFetchNextPageError) void fetchNextPage();
    // `data`: a page can arrive so fast that `isFetching` never changes between two renders.
  }, [everything, data, hasNextPage, isFetching, isFetchNextPageError, fetchNextPage]);

  // The server signs a new address at every read. The first one is kept while it works: images do not blink.
  const addresses = useRef(new Map<ImageId, string>());
  const images = useMemo(() => {
    const seen = new Set<ImageId>();
    return (data?.pages ?? []).flatMap((page) => page.images).filter(({ id }) => !seen.has(id) && Boolean(seen.add(id))).map((image) => {
      const kept = addresses.current.get(image.id);
      if (kept) return kept === image.thumbnailUrl ? image : { ...image, thumbnailUrl: kept };
      if (image.thumbnailUrl) addresses.current.set(image.id, image.thumbnailUrl);
      return image;
    });
  }, [data]);

  const renewed = useRef(new Set<ImageId>());
  /** An address stopped working: ask for a new one, once per image. */
  const renew = useCallback((id: ImageId) => {
    if (renewed.current.has(id)) return;
    renewed.current.add(id);
    addresses.current.delete(id);
    void refetch({ cancelRefetch: false });
  }, [refetch]);

  const remove = useCallback(async (id: ImageId) => {
    await api.delete(`${PATH}/${id}`);
    client.setQueryData<ImagePages>(key, (current) => current && {
      ...current,
      pages: current.pages.map((page) => ({ ...page, images: page.images.filter((image) => image.id !== id) })),
    });
  }, [client, key]);

  return { ...query, images, renew, remove };
}

/** One image by its id, for an address opened before the page that holds it is loaded. */
export function useImage(id: ImageId | null) {
  const account = useStudioAccount();
  return useQuery({
    queryKey: ['thumbnail-studio', account, 'gallery-image', id],
    queryFn: async () => (await api.get(`${PATH}/${id}`)).data.data as LibraryImage,
    enabled: id !== null,
    retry: false,
    gcTime: 0,
  });
}
