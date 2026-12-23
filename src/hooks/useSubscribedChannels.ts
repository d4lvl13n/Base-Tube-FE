import { useInfiniteQuery } from '@tanstack/react-query';
import { getSubscribedChannels } from '../api/channel';

const PAGE = 24;

/** The channels the person subscribed to, the most followed first, a page at a time. */
export const useSubscribedChannels = () =>
  useInfiniteQuery({
    queryKey: ['subscribedChannels', PAGE],
    queryFn: ({ pageParam }) => getSubscribedChannels({ page: pageParam, limit: PAGE, sort: 'subscribers_count' }),
    initialPageParam: 1,
    getNextPageParam: ({ pagination }) => (pagination.hasMore ? pagination.currentPage + 1 : undefined),
    retry: false,
  });
