import React, { useState } from 'react';
import { useChannelInsights } from '../../../../hooks/useAnalyticsData';
import { hubAnalytics } from '../../../copy/hubAnalytics';
import { timeAgo } from '../../../time';
import { Button, LoadError, Notice, Skeleton, Working } from '../../../ui';
import type { Period } from '../address';
import { InsightsReport } from './InsightsReport';
import { failureMessage } from './messages';

const words = hubAnalytics.insights;

export interface InsightsViewProps {
  channelId: string;
  period: Period;
  onOpenVideo: (id: string) => void;
}

/**
 * What to do next. Opening this view asks for the insights of the period, and the server writes
 * them if it has none from the last 24 hours: that is paid work, so nothing else asks for it.
 */
export function InsightsView({ channelId, period, onOpenVideo }: InsightsViewProps) {
  const { insights, meta, isGenerating, isLoading, error, refetch, regenerate, isRegenerating, regenerateError } = useChannelInsights(channelId, period);
  const left = meta?.refreshRemaining;
  // Writing them can take a minute: the button has to show that the second try is running.
  const [retrying, setRetrying] = useState(false);
  const retry = async () => {
    setRetrying(true);
    await refetch();
    setRetrying(false);
  };
  return (
    <>
      {insights && (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-ui-sm text-st-fg-2">
          <p className="flex flex-wrap gap-x-4">
            <span>{words.basedOn(insights.coverage.videos, insights.coverage.views)}</span>
            <span>{words.updated(timeAgo(insights.generatedAt))}</span>
          </p>
          <div className="flex flex-wrap items-center gap-3">
            {left !== undefined && <span className="tabular-nums">{words.left(left)}</span>}
            {/* Switched off when the day's updates are spent: the click would only fail. */}
            <Button loading={isRegenerating} disabled={isLoading || !left} onClick={() => regenerate()}>{words.update}</Button>
          </div>
        </div>
      )}
      <div role="status">
        {isGenerating ? <Working className="mb-6">{words.writing}</Working> : isLoading && <Working className="mb-6">{words.reading}</Working>}
      </div>
      {regenerateError && <Notice tone="danger" className="mb-6">{failureMessage(regenerateError, words.updateFailed)}</Notice>}
      {error && !isLoading && <LoadError className="mb-6" retrying={retrying} onRetry={() => void retry()}>{failureMessage(error, words.failed)}</LoadError>}
      {insights ? <InsightsReport insights={insights} onOpenVideo={onOpenVideo} /> : (isLoading || isGenerating) && <InsightsSkeleton />}
    </>
  );
}

const InsightsSkeleton = () => (
  <div aria-hidden="true">
    <Skeleton className="h-7 w-2/3" />
    <Skeleton className="mt-3 h-4 w-full" />
    <Skeleton className="mt-2 h-4 w-3/4" />
    <div className="mt-8 grid gap-3 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <Skeleton className="h-72 rounded-2xl" />
      <Skeleton className="h-72 rounded-2xl" />
    </div>
  </div>
);
