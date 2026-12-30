/** The periods every statistic of a channel is known for. */
export type AnalyticsPeriod = '7d' | '30d' | 'all';

export interface GrowthSeries {
  /** UTC keys (YYYY-MM-DD): a day per point (7d / 30d), the first day of the month per point (all). */
  data: Array<{ date: string; value: number }>;
  /** Sum over the period. */
  total: number;
  /** % change with the period before; null when that one is 0, or for `all`. */
  trend: number | null;
  /** The same count over the period before; null for `all`. */
  previousTotal: number | null;
  windowDays: number | null;
}

/** `GET /api/v1/analytics/channels/:channelId/growth` (`data`). */
export interface ChannelGrowth {
  period: AnalyticsPeriod;
  granularity: 'day' | 'month';
  timezone: 'UTC';
  metrics: { granularity: 'day' | 'month'; subscribers: GrowthSeries; views: GrowthSeries; engagement: GrowthSeries };
  timestamp: string;
}

/** `GET /api/v1/analytics/channels/:channelId/watch-hours` (`data`). */
export interface ChannelWatchTime {
  channelId: string;
  /** Rounded to one decimal. */
  totalWatchHours: number;
  totalWatchSeconds: number;
  period: string;
  formattedHours: string;
  /** UTC day from which played time is measured accurately. */
  watchTimeAccurateFrom: string;
}

export type VideoPerformanceSort = 'views' | 'likes' | 'comments' | 'average_watch_duration_seconds' | 'average_percentage_viewed' | 'createdAt';

export interface VideoPerformance {
  id: number;
  title: string;
  thumbnail_url: string | null;
  createdAt: string;
  duration: number;
  /** Counted over the period, as are the likes and the comments. */
  views: number;
  likes: number;
  comments: number;
  average_watch_duration_seconds: number;
  average_percentage_viewed: number;
}

/** `GET /api/v1/creators/channels/:channelId/videos/performance` (`data`). Private videos included. */
export interface VideoPerformancePage {
  videos: VideoPerformance[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
  period: AnalyticsPeriod | '90d';
}

/** `GET /api/v1/creators/channels/:channelId/comments/top` (`data`): most liked first, then newest. */
export interface TopComment {
  id: number;
  username: string | null;
  avatar: string | null;
  comment: string;
  likes: number;
  videoTitle: string | null;
  videoId: string;
  date: string;
}
