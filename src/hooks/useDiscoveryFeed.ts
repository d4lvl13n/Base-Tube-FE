import { useInfiniteQuery } from '@tanstack/react-query';
import { getDiscoveryFeed } from '../api/discovery';
import type { GetDiscoveryOptions } from '../types/discovery';

/** The public videos in one order, a page at a time. */
export const useDiscoveryFeed = ({ sort, timeFrame, limit }: Omit<GetDiscoveryOptions, 'page'>, { enabled = true }: { enabled?: boolean } = {}) =>
  useInfiniteQuery({
    queryKey: ['discovery', sort, timeFrame, limit],
    queryFn: ({ pageParam }) => getDiscoveryFeed({ sort, timeFrame, limit, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: ({ pagination }) => (pagination.hasMore ? pagination.page + 1 : undefined),
    enabled,
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: 2,
    refetchOnWindowFocus: false,
  });
