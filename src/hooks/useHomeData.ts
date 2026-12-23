import { useQuery } from '@tanstack/react-query';
import { getFeaturedVideos, getRecommendedVideos, getTrendingVideos } from '../api/video';
import { getPopularChannels } from '../api/channel';

const freshHomeData = { staleTime: 60_000, gcTime: 5 * 60_000, retry: false, refetchOnWindowFocus: false } as const;

/** The first videos of the home page. */
export const useFeaturedVideos = ({ enabled = true }: { enabled?: boolean } = {}) =>
  useQuery({ queryKey: ['videos', 'featured', 3], queryFn: () => getFeaturedVideos(3), enabled, ...freshHomeData });

/** Independent sections: one slow source must not hold the ready ones. */
export function useHomeData() {
  const featured = useFeaturedVideos();
  const trending = useQuery({ queryKey: ['videos', 'trending', 'week', 12], queryFn: () => getTrendingVideos({ limit: 12, timeFrame: 'week', sort: 'trending' }), ...freshHomeData });
  const recommended = useQuery({ queryKey: ['videos', 'recommended', 1, 24], queryFn: () => getRecommendedVideos(1, 24), ...freshHomeData });
  const channels = useQuery({ queryKey: ['channels', 'popular', 1, 12], queryFn: () => getPopularChannels(1, 12), ...freshHomeData });
  return { featured, trending, recommended, channels };
}
