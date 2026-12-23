import { useInfiniteQuery } from '@tanstack/react-query';
import { getChannelVideos, type ChannelVideoQuery } from '../../../api/channel';
import { channelVideosKey, type ChannelVideoPage, type ChannelVideoPages } from '../videos/videoCache';
import type { Video } from '../../../types/video';

const LATEST: ChannelVideoQuery = { limit: 5, sort: 'newest' };
const isWorking = ({ status }: Video) => status === 'pending' || status === 'processing';

/**
 * The channel's five newest videos. Stored like the lists of the Videos page (pages under the same
 * key), so what is changed or deleted there is changed or deleted here.
 */
export function useLatestVideos(channelId: string | undefined) {
  const queryKey = channelVideosKey(channelId ?? '', LATEST);
  const query = useInfiniteQuery<ChannelVideoPage, Error, ChannelVideoPages, typeof queryKey, number>({
    queryKey,
    queryFn: ({ signal }) => getChannelVideos(channelId!, 1, LATEST, signal),
    initialPageParam: 1,
    getNextPageParam: () => undefined,
    enabled: !!channelId,
    staleTime: 60_000,
    // A video being processed changes on its own.
    refetchInterval: ({ state }) => (state.data?.pages[0]?.data.some(isWorking) ? 20_000 : false),
  });
  const page = query.data?.pages[0];
  return { ...query, videos: page?.data, total: page?.pagination.total };
}
