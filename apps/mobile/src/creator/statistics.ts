import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { AnalyticsPeriod, ChannelWatchTime, GrowthSeries } from '@basetube/api';
import { useMember } from '../auth/session';
import { api } from '../lib/client';

/** The channels of the person, the one with the most videos first: it is the one they open the page for. */
export const useMyChannels = () => useQuery({
  queryKey: ['my-channels'],
  queryFn: async () => (await api.channels.mine()).sort((a, b) => (b.videos_count ?? 0) - (a.videos_count ?? 0)),
  enabled: useMember(),
});

/** The videos asked at once, and the comments. */
export const VIDEOS = 20;
const COMMENTS = 5;

/** One request per thing, so that a failure stays where it is. The last figures stay while others load. */
export function useStatistics(id: number, period: AnalyticsPeriod) {
  // Another channel's figures are never shown in the place of this one's.
  const key = (...rest: string[]) => ['statistics', id, ...rest];
  const kept = <T,>(previous: T | undefined, query: { queryKey: readonly unknown[] } | undefined) => (query?.queryKey[1] === id ? keepPreviousData(previous) : undefined);
  return {
    growth: useQuery({ queryKey: key('growth', period), queryFn: () => api.analytics.growth(id, period), placeholderData: kept }),
    time: useQuery({ queryKey: key('time', period), queryFn: () => api.analytics.watchTime(id, period), placeholderData: kept }),
    allTime: useQuery({ queryKey: key('time', 'all'), queryFn: () => api.analytics.watchTime(id, 'all') }),
    videos: useQuery({ queryKey: key('videos', period), queryFn: () => api.analytics.videos(id, { period, limit: VIDEOS }), placeholderData: kept }),
    comments: useQuery({ queryKey: key('comments', period), queryFn: () => api.analytics.topComments(id, period, COMMENTS), placeholderData: kept }),
  };
}

/** A count as the server sent it. What is missing is null, not 0. */
export const known = (value: number | null | undefined): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null);
export const written = (value: number | null): string | null => (value === null ? null : value.toLocaleString('en-US'));

/** "45 s", "1 min 30 s", then "2.5 hours": the first week of a channel is not "0.0 hours". */
export function watched(time: Pick<ChannelWatchTime, 'totalWatchSeconds'> | undefined): string | null {
  const seconds = known(time?.totalWatchSeconds);
  if (seconds === null) return null;
  const whole = Math.max(0, Math.round(seconds));
  if (whole < 60) return `${whole} s`;
  if (whole < 3600) return whole % 60 ? `${Math.floor(whole / 60)} min ${whole % 60} s` : `${whole / 60} min`;
  return `${(whole / 3600).toFixed(1)} hours`;
}

/** The server counts days and months in UTC: a date is written as it is, never moved to another time zone. */
export const pointsOf = (series: GrowthSeries, granularity: 'day' | 'month') => series.data.map(({ date, value }) => ({
  key: date,
  label: new Date(`${date.slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', ...(granularity === 'month' ? { year: 'numeric' } : { day: 'numeric' }) }),
  value: known(value) ?? 0,
}));
