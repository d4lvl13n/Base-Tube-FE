import { useInfiniteQuery } from '@tanstack/react-query';
import { getChannels } from '../api/channel';
import type { GetChannelsOptions } from '../types/channel';

/** Every channel in one order, a page at a time. */
export const useChannels = ({ sort = 'subscribers_count', limit = 24 }: Pick<GetChannelsOptions, 'sort' | 'limit'> = {}) =>
  useInfiniteQuery({
    queryKey: ['channels', { sort, limit }],
    queryFn: ({ pageParam }) => getChannels({ sort, limit, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: ({ hasMore, currentPage }) => (hasMore ? (currentPage ?? 0) + 1 : undefined),
  });
