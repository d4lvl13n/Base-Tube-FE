import React from 'react';
import { useGrowthHistory } from '../../../hooks/useGrowth';
import type { GrowthHistoryEntry } from '../../../types/growth';
import { common } from '../../copy/common';
import { profile } from '../../copy/profile';
import { shortDay } from '../../time';
import { Button, LoadError, Skeleton } from '../../ui';
import { missionTitle } from './missionRules';

const text = profile.points;

/** Why the points moved, in our words. */
export function reasonOf({ sourceType, scoreCode, eventType }: GrowthHistoryEntry): string {
  if (sourceType === 'mission') {
    const name = missionTitle(scoreCode ?? '', '');
    return name ? text.mission(name) : text.missionDone;
  }
  return text.reasons[eventType ?? ''] ?? text.reasons[scoreCode ?? ''] ?? text.adjustment;
}

/** Every change of the balance, the latest first. */
export function PointsHistory() {
  const { data, isPending, isFetching, isFetchingNextPage, hasNextPage, fetchNextPage, refetch } = useGrowthHistory();
  const entries = data?.pages.flatMap((page) => page.entries);
  if (entries && !entries.length) return null;
  return (
    <section aria-labelledby="points-history" className="mt-10">
      <h2 id="points-history" className="mb-1 text-title font-semibold text-st-fg">{text.history}</h2>
      {isPending ? (
        <div aria-hidden="true">{Array.from({ length: 5 }, (_, row) => <div key={row} className="flex h-12 items-center justify-between"><Skeleton className="h-4 w-40" /><Skeleton className="h-4 w-12" /></div>)}</div>
      ) : !entries ? (
        <LoadError className="mt-2" retrying={isFetching} onRetry={() => void refetch()}>{text.historyFailed}</LoadError>
      ) : (
        <>
          <ul className="divide-y divide-st-line">
            {entries.map((entry) => (
              <li key={entry.id} className="flex min-h-12 items-center gap-4 py-2 text-ui">
                <span className="min-w-0 flex-1 truncate text-st-fg">{reasonOf(entry)}</span>
                <span className="shrink-0 text-ui-sm tabular-nums text-st-fg-2">{shortDay(entry.createdAt)}</span>
                <span className="w-16 shrink-0 text-right font-medium tabular-nums text-st-fg">{text.signed(entry.amount)}</span>
              </li>
            ))}
          </ul>
          {hasNextPage && <Button size="sm" className="mt-4" loading={isFetchingNextPage} onClick={() => void fetchNextPage()}>{common.showMore}</Button>}
        </>
      )}
    </section>
  );
}
