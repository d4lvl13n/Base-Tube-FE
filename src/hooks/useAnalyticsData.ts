import { QueryClient, queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getGrowthMetrics,
  getChannelWatchHours,
  getChannelViewMetrics,
  isDetailedViewMetrics,
  getChannelDemographics,
  getChannelInsights
} from '../api/analytics';
import type {
  GrowthMetrics,
  CreatorWatchHours,
  BasicViewMetrics,
  ChannelDemographics,
} from '../types/analytics';
import type { InsightsPeriod } from '../types/insights';
import type { InsightsResponse } from '../api/analytics';
import { useEffect, useState } from 'react';
import { queryKeys } from '../utils/queryKeys';

// A creator dashboard tab mounts ~12 queries at once. With staleTime: 0 and
// refetchOnWindowFocus: true every tab switch (and every alt-tab back to the
// browser) replayed all of them, which is what was tripping the analytics rate
// limiter — see docs/ANALYTICS_REVIEW_2026-08-29.md (finding 22).
const ANALYTICS_QUERY_DEFAULTS = {
  staleTime: 60_000,
  gcTime: 5 * 60 * 1000,
  refetchOnWindowFocus: false,
  retry: 2
} as const;

/**
 * Drop every cached analytics query for a channel.
 *
 * This is for MUTATIONS ONLY — publishing, editing, deleting or changing the
 * visibility of a video changes numbers the server already returned, and
 * nothing else will tell React Query about it.
 *
 * It is NOT for period changes. Every period-sensitive query carries the period
 * in its key, so selecting a new period fetches the new key on its own; forcing
 * a broad invalidation first also refetched the OLD period's queries, which is
 * where ~19 requests per selector change came from.
 *
 * Every analytics query lives under the ['analytics', channelId, ...] prefix —
 * including the Video Performance table, which used to sit on its own
 * ['channelVideoPerformance', ...] key and was therefore missed entirely (it
 * has a 5 minute staleTime, so it served pre-mutation rows the longest). The
 * namespace also keeps this helper off the non-analytics ['channel', id]
 * channel-detail query of queries/publicContent, which it used to blow away as
 * collateral.
 */
export const invalidateChannelAnalytics = async (
  queryClient: QueryClient,
  channelId?: string
): Promise<void> => {
  if (!channelId) return;
  await queryClient.invalidateQueries({
    queryKey: queryKeys.analytics.channel(channelId),
    exact: false,
    refetchType: 'active'
  });
};

/**
 * The requests more than one screen makes. Same key, same answer: a figure read
 * on the dashboard is already there when the statistics open.
 */
export const analyticsQueries = {
  /** All-time views, without the breakdown by period. */
  viewMetrics: (channelId: string | undefined) => queryOptions<BasicViewMetrics, Error>({
    queryKey: queryKeys.analytics.channelMetric(channelId, 'viewMetrics'),
    queryFn: async () => {
      const result = await getChannelViewMetrics(channelId!, false);
      if (isDetailedViewMetrics(result)) {
        const { viewsByPeriod, ...basicMetrics } = result;
        return basicMetrics;
      }
      return result;
    },
    enabled: !!channelId,
    ...ANALYTICS_QUERY_DEFAULTS
  }),
  growth: (channelId: string | undefined, period: '7d' | '30d' | 'all') => queryOptions<GrowthMetrics, Error>({
    queryKey: queryKeys.analytics.channelMetric(channelId, 'growthMetrics', period),
    queryFn: () => getGrowthMetrics(period, channelId!),
    enabled: !!channelId,
    ...ANALYTICS_QUERY_DEFAULTS
  }),
  watchHours: (channelId: string | undefined, period: '7d' | '30d' | 'all' | 'all-time') => queryOptions<CreatorWatchHours, Error>({
    queryKey: queryKeys.analytics.channelMetric(channelId, 'watchHours', period),
    // No period means all time.
    queryFn: () => period === '7d' || period === '30d' ? getChannelWatchHours(channelId!, period) : getChannelWatchHours(channelId!),
    enabled: !!channelId,
    ...ANALYTICS_QUERY_DEFAULTS
  })
};

/**
 * Whether the Audience tab may be shown for this channel.
 *
 * The tab is hidden because its numbers were wrong (cumulative per-country
 * counters summed across days). The backend is rebuilding it; it comes back
 * ONLY when the API answers with a `measuredSince` date. Until then the
 * answer is "hidden".
 *
 * This is ONE request per channel per browser session (staleTime: Infinity),
 * not one per tab mount and period as before — knowing whether the flag is
 * there needs one answer from the API.
 */
export const useAudienceAvailability = (channelId?: string) => {
  const query = useQuery<ChannelDemographics, Error>({
    queryKey: queryKeys.analytics.channelMetric(channelId, 'demographicsAvailability'),
    queryFn: () => getChannelDemographics(channelId!, 'last30'),
    enabled: !!channelId,
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnWindowFocus: false,
    retry: false
  });
  return { measuredSince: audienceReliableSince(query.data) };
};

/** The valid `measuredSince` date of a demographics response, or null. */
export const audienceReliableSince = (
  demographics: Pick<ChannelDemographics, 'measuredSince'> | null | undefined
): string | null => {
  const value = demographics?.measuredSince;
  if (typeof value !== 'string' || value.trim() === '') return null;
  return Number.isNaN(Date.parse(value)) ? null : value;
};

/**
 * Creator AI Insights v2 — one channel, one period.
 *
 * The key includes the period because the report IS period-scoped: the coverage strip
 * ("based on 47 views over 7 days") and every fact in it describe that window, and
 * reusing one period's answer for another would be the same class of mislabelling the
 * rest of this dashboard was just cleaned of.
 *
 * `regenerate()` is the "Regenerate" button: it bypasses the backend's 24 h cache, costs
 * one of the day's allowances, and writes the answer straight into the query cache so
 * the card updates without a second round trip.
 *
 * A `generating` response means another request already holds the backend's generation
 * lock. We poll rather than error: the answer is being paid for right now, and starting
 * a second identical run is the one thing worse than waiting.
 */
export const useChannelInsights = (channelId: string | undefined, period: InsightsPeriod) => {
  const queryClient = useQueryClient();
  const queryKey = queryKeys.analytics.channelMetric(channelId, 'insights', period);

  /**
   * The `generatedAt` of the report we are waiting to see REPLACED.
   *
   * A regeneration that loses the backend's generation lock comes back as 202, and the
   * cached report on screen is still the old one. Without this marker the hook would see
   * a perfectly good `ready` payload, stop polling, and the Regenerate button would look
   * like it had done nothing — while somebody's generation was still running and paid
   * for. We poll until the stamp moves.
   */
  const [awaitingReplacementOf, setAwaitingReplacementOf] = useState<string | null>(null);

  const { data, isLoading, error, refetch } = useQuery<InsightsResponse, Error>({
    queryKey,
    queryFn: () => {
      if (!channelId) throw new Error('Channel ID is required for insights');
      return getChannelInsights(channelId, period);
    },
    enabled: !!channelId,
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchInterval: (query) => {
      const current = query.state.data as InsightsResponse | undefined;
      // Someone else's generation is in flight.
      if (current?.status === 'generating') return 5000;
      // Our regeneration is in flight and this is still the report it will replace.
      if (
        awaitingReplacementOf &&
        current?.status === 'ready' &&
        current.data.generatedAt === awaitingReplacementOf
      ) {
        return 5000;
      }
      return false;
    },
    // A generation is expensive. Retrying a failure automatically would spend a second
    // one on a backend that has already told us it could not produce a report.
    retry: false
  });

  const ready = data?.status === 'ready' ? data : undefined;

  // Stop waiting the moment a newer report lands.
  useEffect(() => {
    if (awaitingReplacementOf && ready && ready.data.generatedAt !== awaitingReplacementOf) {
      setAwaitingReplacementOf(null);
    }
  }, [awaitingReplacementOf, ready]);

  const regenerate = useMutation({
    mutationFn: () => {
      if (!channelId) throw new Error('Channel ID is required for insights');
      return getChannelInsights(channelId, period, { refresh: true });
    },
    onSuccess: (fresh) => {
      if (fresh.status === 'ready') {
        queryClient.setQueryData(queryKey, fresh);
        setAwaitingReplacementOf(null);
        return;
      }
      // 202: another request is already generating. Keep the report on screen — writing
      // `generating` into the query cache would blank the card — and start waiting for a
      // newer `generatedAt`.
      setAwaitingReplacementOf(ready?.data.generatedAt ?? fresh.previous?.generatedAt ?? null);
    }
  });

  const isGenerating =
    data?.status === 'generating' ||
    (!!awaitingReplacementOf && ready?.data.generatedAt === awaitingReplacementOf);

  return {
    // While a generation is in flight and we have nothing else, the backend's `previous`
    // gives a cold tab something true to render rather than an empty card.
    insights: ready?.data ?? (data?.status === 'generating' ? data.previous : undefined),
    meta: ready?.meta,
    isGenerating,
    isLoading,
    error,
    refetch,
    regenerate: regenerate.mutate,
    isRegenerating: regenerate.isPending || isGenerating,
    regenerateError: regenerate.error as Error | null
  };
};
