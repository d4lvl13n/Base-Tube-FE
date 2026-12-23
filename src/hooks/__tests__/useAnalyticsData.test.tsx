import React from 'react';
import { QueryClient, QueryClientProvider, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { statistics } from '../../studio/hub/analytics/queries';
import { invalidationHelpers, queryKeys } from '../../utils/queryKeys';
import { audienceReliableSince, invalidateChannelAnalytics, useAudienceAvailability, useChannelInsights } from '../useAnalyticsData';
import { channelQueryOptions } from '../../queries/publicContent';

const mockApi = {
  getGrowthMetrics: jest.fn(),
  getSocialMetrics: jest.fn(),
  getChannelDemographics: jest.fn(),
  getChannelInsights: jest.fn(),
  getChannelVideosPerformance: jest.fn(),
};
// The channel's own record, which is not a statistic.
const mockGetChannelById = jest.fn();

jest.mock('../../api/analytics', () => ({
  getGrowthMetrics: (...args: unknown[]) => mockApi.getGrowthMetrics(...args),
  getSocialMetrics: (...args: unknown[]) => mockApi.getSocialMetrics(...args),
  getChannelDemographics: (...args: unknown[]) => mockApi.getChannelDemographics(...args),
  getChannelInsights: (...args: unknown[]) => mockApi.getChannelInsights(...args),
  getChannelVideosPerformance: (...args: unknown[]) => mockApi.getChannelVideosPerformance(...args),
}));
jest.mock('../../api/channel', () => ({ getChannelById: (...args: unknown[]) => mockGetChannelById(...args), getChannelByHandle: jest.fn() }));

const setup = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  return { queryClient, wrapper };
};

/** What the statistics keep open at once: figures, the table of videos, the report. */
const useStatistics = (period: '7d' | '30d' = '7d') => ({
  growth: useQuery(statistics.growth('1', period)),
  replies: useQuery(statistics.replies('1')),
  videos: useInfiniteQuery(statistics.videos('1', period, 'views', 'desc')),
  insights: useChannelInsights('1', period),
});
const calls = () => Object.fromEntries(Object.entries(mockApi).map(([name, fn]) => [name, fn.mock.calls.length]));

beforeEach(() => {
  mockApi.getGrowthMetrics.mockReset().mockResolvedValue({ metrics: {} });
  mockApi.getSocialMetrics.mockReset().mockResolvedValue({ interactions: {} });
  mockApi.getChannelDemographics.mockReset().mockResolvedValue({ geoDistribution: [], deviceUsage: [] });
  mockApi.getChannelInsights.mockReset().mockResolvedValue({ status: 'ready', data: { generatedAt: '2026-11-14T00:00:00.000Z' }, meta: {} });
  mockApi.getChannelVideosPerformance.mockReset().mockResolvedValue({ videos: [], pagination: { total: 0, page: 1, limit: 50, totalPages: 0 } });
  mockGetChannelById.mockReset().mockResolvedValue({ channel: { id: 1, subscribers_count: 3 } });
});

it('asks again only for what depends on the period when the period changes', async () => {
  const { wrapper } = setup();
  const { result, rerender } = renderHook(({ period }: { period: '7d' | '30d' }) => useStatistics(period), { wrapper, initialProps: { period: '7d' } });
  await waitFor(() => expect(result.current.videos.isSuccess && result.current.growth.isSuccess && result.current.replies.isSuccess).toBe(true));
  rerender({ period: '30d' });
  await waitFor(() => expect(calls()).toEqual({ getGrowthMetrics: 2, getSocialMetrics: 1, getChannelDemographics: 0, getChannelInsights: 2, getChannelVideosPerformance: 2 }));
});

describe('after a video is published, edited or deleted', () => {
  const open = async () => {
    const { queryClient, wrapper } = setup();
    const { result } = renderHook(() => ({ ...useStatistics(), channel: useQuery(channelQueryOptions(1)) }), { wrapper });
    await waitFor(() => expect(calls()).toEqual({ getGrowthMetrics: 1, getSocialMetrics: 1, getChannelDemographics: 0, getChannelInsights: 1, getChannelVideosPerformance: 1 }));
    await waitFor(() => expect(result.current.growth.isSuccess && result.current.videos.isSuccess && !result.current.insights.isLoading).toBe(true));
    await waitFor(() => expect(mockGetChannelById).toHaveBeenCalledTimes(1));
    return queryClient;
  };

  it('reads every statistic of the channel again, the table of videos included, and leaves its record alone', async () => {
    const queryClient = await open();
    await act(async () => { await invalidateChannelAnalytics(queryClient, '1'); });
    expect(calls()).toEqual({ getGrowthMetrics: 2, getSocialMetrics: 2, getChannelDemographics: 0, getChannelInsights: 2, getChannelVideosPerformance: 2 });
    expect(mockGetChannelById).toHaveBeenCalledTimes(1);
  });

  it('reaches the same requests through the shared helper', async () => {
    const queryClient = await open();
    await act(async () => { invalidationHelpers.invalidateAnalytics(queryClient, 'channel', '1'); });
    await waitFor(() => expect(mockApi.getGrowthMetrics).toHaveBeenCalledTimes(2));
  });

  it('does nothing without a channel', async () => {
    const { queryClient } = setup();
    await expect(invalidateChannelAnalytics(queryClient, undefined)).resolves.toBeUndefined();
  });
});

it('names every statistic under its channel, away from the channel record', () => {
  const prefix = queryKeys.analytics.channel('1');
  expect(prefix).toEqual(['analytics', '1']);
  for (const { queryKey } of [statistics.growth('1', '7d'), statistics.replies('1'), statistics.videos('1', '7d', 'views', 'desc')]) {
    expect(queryKey.slice(0, 2)).toEqual(prefix);
  }
  expect(queryKeys.channel.byId('1')).toEqual(['channel', '1']);
});

describe('where viewers are', () => {
  it('shows only once the server says since when it measures', async () => {
    const first = setup();
    const { result } = renderHook(() => useAudienceAvailability('1'), { wrapper: first.wrapper });
    await waitFor(() => expect(mockApi.getChannelDemographics).toHaveBeenCalledTimes(1));
    expect(result.current.measuredSince).toBeNull();

    mockApi.getChannelDemographics.mockResolvedValue({ geoDistribution: [], deviceUsage: [], measuredSince: '2026-11-14T00:00:00.000Z' });
    const view = renderHook(() => useAudienceAvailability('1'), { wrapper: setup().wrapper });
    await waitFor(() => expect(view.result.current.measuredSince).toBe('2026-11-14T00:00:00.000Z'));
  });

  it('accepts only a real date', () => {
    expect(audienceReliableSince(undefined)).toBeNull();
    expect(audienceReliableSince({ measuredSince: null })).toBeNull();
    expect(audienceReliableSince({ measuredSince: '' })).toBeNull();
    expect(audienceReliableSince({ measuredSince: 'soon' })).toBeNull();
    expect(audienceReliableSince({ measuredSince: '2026-11-14' })).toBe('2026-11-14');
  });
});
