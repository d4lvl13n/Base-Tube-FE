import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { growthApi } from '../api/growth';
import type { GrowthLeaderboardData, GrowthMeData, GrowthMissionsData } from '../types/growth';

export const useGrowthMe = () =>
  useQuery<GrowthMeData>({
    queryKey: ['growth', 'me'],
    queryFn: growthApi.getGrowthMe,
    staleTime: 60_000,
  });

export const useGrowthMissions = () =>
  useQuery<GrowthMissionsData>({
    queryKey: ['growth', 'missions'],
    queryFn: growthApi.getGrowthMissions,
    staleTime: 60_000,
  });

/** Every change of the points balance, a page at a time. */
export const useGrowthHistory = (limit = 20) =>
  useInfiniteQuery({
    queryKey: ['growth', 'history', limit],
    queryFn: ({ pageParam }) => growthApi.getGrowthHistory({ limit, offset: pageParam, layer: 'xp' }),
    initialPageParam: 0,
    getNextPageParam: ({ pagination }) => (pagination.hasMore ? pagination.offset + pagination.limit : undefined),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });

export const useGrowthLeaderboard = (params?: {
  limit?: number;
  mode?: 'xp' | 'reputation' | 'credits';
}) =>
  useQuery<GrowthLeaderboardData>({
    queryKey: ['growth', 'leaderboard', params?.limit ?? 50, params?.mode ?? 'default'],
    queryFn: () => growthApi.getGrowthLeaderboard(params),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
