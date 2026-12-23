import { type InfiniteData, infiniteQueryOptions, keepPreviousData, queryOptions } from '@tanstack/react-query';
import {
  getChannelDemographics, getChannelVideosPerformance, getChannelWatchPatterns, getEngagementTrends, getSocialMetrics, getTopComments, getTopSharedContent,
} from '../../../api/analytics';
import { analyticsQueries } from '../../../hooks/useAnalyticsData';
import type { DemographicsPeriod, VideoPerformanceResponse } from '../../../types/analytics';
import { queryKeys } from '../../../utils/queryKeys';
import type { Period, SortOrder, VideoPeriod, VideoSort } from './address';

const { channelMetric } = queryKeys.analytics;

/**
 * Each request already tries three times before it fails: asking again here would only make the
 * failure slow to show. The figures of the last period stay in place while the next ones load.
 */
const SHARED = { staleTime: 60_000, gcTime: 5 * 60_000, refetchOnWindowFocus: false, retry: false, placeholderData: keepPreviousData } as const;

const DEMOGRAPHICS: Record<Period, DemographicsPeriod> = { '7d': 'last7', '30d': 'last30', all: 'allTime' };

const SORT_FIELDS = {
  views: 'views',
  likes: 'likes',
  comments: 'comments',
  time: 'average_watch_duration_seconds',
  part: 'average_percentage_viewed',
  added: 'createdAt',
} as const;
/** The most the server gives at once: finding a video by its title takes them all. */
const PAGE_SIZE = 50;

/** What the statistics read, one request per thing: a view asks only for what it draws, and a failure stays where it is. */
export const statistics = {
  growth: (channelId: string, period: Period) => ({ ...analyticsQueries.growth(channelId, period), placeholderData: keepPreviousData }),
  /** All time is stored under one name, the one the dashboard uses. */
  watchTime: (channelId: string, period: Period) => ({ ...analyticsQueries.watchHours(channelId, period === 'all' ? 'all-time' : period), placeholderData: keepPreviousData }),
  allViews: analyticsQueries.viewMetrics,
  patterns: (channelId: string, period: VideoPeriod) => queryOptions({
    queryKey: channelMetric(channelId, 'channelWatchPatterns', period),
    queryFn: () => getChannelWatchPatterns(channelId, period),
    ...SHARED,
  }),
  places: (channelId: string, period: Period) => queryOptions({
    queryKey: channelMetric(channelId, 'demographics', DEMOGRAPHICS[period]),
    queryFn: () => getChannelDemographics(channelId, DEMOGRAPHICS[period]),
    ...SHARED,
  }),
  reactions: (channelId: string, period: Period) => queryOptions({
    queryKey: channelMetric(channelId, 'engagementTrends', period),
    queryFn: () => getEngagementTrends(channelId, period),
    ...SHARED,
  }),
  replies: (channelId: string) => queryOptions({
    queryKey: channelMetric(channelId, 'socialMetrics'),
    queryFn: () => getSocialMetrics(channelId),
    ...SHARED,
  }),
  mostShared: (channelId: string, period: Period) => queryOptions({
    queryKey: channelMetric(channelId, 'topSharedContent', period),
    queryFn: () => getTopSharedContent(channelId, 5, period),
    ...SHARED,
  }),
  topComments: (channelId: string, period: Period) => queryOptions({
    queryKey: channelMetric(channelId, 'topComments', period),
    queryFn: () => getTopComments(channelId, period, 5),
    ...SHARED,
  }),
  videos: (channelId: string, period: VideoPeriod, sort: VideoSort, order: SortOrder) => {
    const asked = { limit: PAGE_SIZE, sort_by: SORT_FIELDS[sort], order, period };
    return infiniteQueryOptions<VideoPerformanceResponse, Error, InfiniteData<VideoPerformanceResponse, number>, ReturnType<typeof channelMetric>, number>({
      queryKey: channelMetric(channelId, 'videoPerformance', 'pages', asked),
      queryFn: ({ pageParam }) => getChannelVideosPerformance(channelId, { ...asked, page: pageParam }),
      initialPageParam: 1,
      getNextPageParam: ({ pagination }) => (pagination.page < pagination.totalPages ? pagination.page + 1 : undefined),
      ...SHARED,
    });
  },
};
