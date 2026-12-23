import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { creditsApi } from '../../api/credits';
import { useStudioAccount } from '../../hooks/useStudioAccount';
import { shortDate } from '../../hooks/useSubscription';
import { common } from '../copy/common';
import { planCredits as text } from '../copy/settings';
import { Button, LoadError, Skeleton } from '../ui';
import { creditEntries, creditEntryLabel, creditEntryPrice } from './creditEntries';
import { Block } from './Block';

const FIRST = 6;

/** Credits bought and received, the newest first. An account without any shows nothing. */
export function Purchases() {
  const account = useStudioAccount();
  const [all, setAll] = useState(false);
  // The newest 100 lines of the ledger, the most the server gives.
  const ledger = useQuery({
    queryKey: ['credits', account, 'ledger'],
    queryFn: () => creditsApi.getCreditLedger({ limit: 100 }),
    enabled: account !== 'anonymous',
    retry: false,
    staleTime: 30_000,
  });
  const entries = creditEntries(ledger.data);
  if (ledger.isSuccess && !entries.length) return null;
  return (
    <Block title={text.history}>
      {ledger.isError ? (
        <LoadError onRetry={() => { void ledger.refetch(); }} retrying={ledger.isFetching}>{text.historyFailed}</LoadError>
      ) : ledger.isSuccess ? (
        <>
          <ul className="divide-y divide-st-line">
            {(all ? entries : entries.slice(0, FIRST)).map((entry, index) => {
              const price = creditEntryPrice(entry);
              return (
                <li key={entry.id ?? `${entry.createdAt}-${index}`} className="flex items-center gap-4 py-3 text-ui-sm tabular-nums first:pt-0">
                  <span className="flex min-w-0 flex-1 gap-2">
                    <span className="truncate text-st-fg">{creditEntryLabel(entry)}</span>
                    {price && <span className="shrink-0 text-st-fg-3">{price}</span>}
                  </span>
                  <span className="shrink-0 text-st-fg-3">{shortDate(entry.createdAt)}</span>
                  <span className="w-14 shrink-0 text-right font-medium text-st-fg">{entry.balanceDelta < 0 ? '−' : '+'}{Math.abs(entry.balanceDelta).toLocaleString('en-US')}</span>
                </li>
              );
            })}
          </ul>
          {entries.length > FIRST && <Button size="sm" className="mt-3" onClick={() => setAll(!all)}>{all ? common.showLess : common.showMore}</Button>}
        </>
      ) : (
        <div role="status" aria-label={common.loading} className="space-y-6 py-1">{[0, 1, 2].map((line) => <Skeleton key={line} className="h-3.5" />)}</div>
      )}
    </Block>
  );
}
