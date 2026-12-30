import type { AxiosInstance } from 'axios';
import type { AnalyticsPeriod, ChannelGrowth, ChannelWatchTime, TopComment, VideoPerformancePage, VideoPerformanceSort } from '../types/analytics';
import type { SuccessEnvelope } from '../types/common';

/** The statistics of a channel. All need the owner's session; another person's channel is refused. */
export function createAnalyticsApi(http: AxiosInstance) {
  const read = async <T>(path: string, params: Record<string, string | number>): Promise<T> => (await http.get<SuccessEnvelope<T>>(path, { params })).data.data;
  return {
    /** `GET /api/v1/analytics/channels/:channelId/growth` — views, subscribers and reactions over time. */
    growth: (channelId: string | number, period: AnalyticsPeriod) => read<ChannelGrowth>(`/api/v1/analytics/channels/${channelId}/growth`, { period }),

    /** `GET /api/v1/analytics/channels/:channelId/watch-hours` */
    watchTime: (channelId: string | number, period: AnalyticsPeriod) => read<ChannelWatchTime>(`/api/v1/analytics/channels/${channelId}/watch-hours`, { period }),

    /** `GET /api/v1/creators/channels/:channelId/videos/performance` — 50 videos a page at most. */
    videos: (channelId: string | number, { period = 'all', sort = 'views', page = 1, limit = 20 }: { period?: AnalyticsPeriod; sort?: VideoPerformanceSort; page?: number; limit?: number } = {}) =>
      read<VideoPerformancePage>(`/api/v1/creators/channels/${channelId}/videos/performance`, { period, sort_by: sort, order: 'desc', page, limit }),

    /** `GET /api/v1/creators/channels/:channelId/comments/top` */
    topComments: (channelId: string | number, period: AnalyticsPeriod, limit = 5) => read<TopComment[]>(`/api/v1/creators/channels/${channelId}/comments/top`, { period, limit }),
  };
}

export type AnalyticsApi = ReturnType<typeof createAnalyticsApi>;
