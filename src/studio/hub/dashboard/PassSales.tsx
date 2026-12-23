import React, { useMemo } from 'react';
import { formatMinor, formatMomentDate, isActivePair, pairMoneyLines } from '../business/businessFormat';
import { resolvePeriod } from '../business/businessPeriod';
import { periodParams } from '../business/useBusinessScope';
import { useBusinessCustomers, useBusinessOverview } from '../../../hooks/useCreatorBusiness';
import { hub } from '../../copy/hub';
import { Avatar, ButtonLink, EmptyState, Figure, Figures, LinkRow, LoadError, Notice, Panel, Skeleton } from '../../ui';

const words = hub.sales;
const LOCALE = 'en-US';
const CUSTOMERS = 5;
const number = (value: number) => value.toLocaleString(LOCALE);
const amount = (minor: number, { currency, decimals }: { currency: string; decimals: number }) => formatMinor(minor, currency, decimals, { locale: LOCALE });

/** What the channel sold in the last 7 days, and who bought. Drawn only where passes are open. */
export function PassSales({ channelId }: { channelId: number }) {
  const scope = useMemo(() => ({ ...periodParams(resolvePeriod({ preset: '7d' })), channelId }), [channelId]);
  const search = `?period=7d&channel=${channelId}`;
  const overview = useBusinessOverview(scope);
  const sales = overview.data;
  const sold = (sales?.totals.purchases ?? 0) > 0;
  const customers = useBusinessCustomers({ ...scope, page: 1, pageSize: CUSTOMERS, sort: 'last_purchase', dir: 'desc' }, { enabled: sold });

  if (sales?.scope.passCount === 0) {
    return (
      <Panel title={hub.nav.passes}>
        <EmptyState className="py-8" heading="h2" title={words.empty} action={<ButtonLink to="/creator-hub/create-content-pass">{words.create}</ButtonLink>} />
      </Panel>
    );
  }

  const pairs = sales ? pairMoneyLines(sales.totals.money, sales.previous?.money ?? []) : [];
  // A currency nobody paid in this week is not drawn, unless there is no other.
  const paid = pairs.filter(isActivePair);
  const earnings = paid.length ? paid : pairs.slice(0, 1);
  const loading = overview.isPending;

  return (
    <Panel title={words.title} actions={<ButtonLink to={`/creator-hub/business${search}`} variant="ghost" size="sm">{words.all}</ButtonLink>}>
      {overview.isError && !sales ? (
        <LoadError retrying={overview.isFetching} onRetry={() => void overview.refetch()}>{words.failed}</LoadError>
      ) : (
        <>
          {sales && !sales.salesEnabled && <Notice tone="warning" className="mb-5" title={words.off} />}
          <Figures className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
            {earnings.map((pair) => (
              <Figure
                key={pair.currency}
                label={earnings.length > 1 ? words.earningsIn(pair.currency) : words.earnings}
                value={amount(pair.current?.proceeds ?? 0, pair)}
                detail={sales?.previous && words.amountBefore(amount(pair.previous?.proceeds ?? 0, pair))}
              />
            ))}
            {!earnings.length && <Figure label={words.earnings} loading={loading} value={number(0)} />}
            <Figure label={words.purchases} loading={loading} value={number(sales?.totals.purchases ?? 0)} detail={sales?.previous && hub.week.weekBefore(sales.previous.purchases)} />
            <Figure label={words.customersCount} loading={loading} value={number(sales?.totals.buyers ?? 0)} detail={sales && words.newBuyers(sales.totals.newBuyers)} />
          </Figures>
          {sold && (
            <section aria-labelledby="latest-customers" className="mt-8">
              <h3 id="latest-customers" className="mb-1 text-ui font-semibold">{words.latestCustomers}</h3>
              {customers.isError && !customers.data ? (
                <LoadError retrying={customers.isFetching} onRetry={() => void customers.refetch()}>{words.failedCustomers}</LoadError>
              ) : customers.data ? (
                <ul className="-mx-3">
                  {customers.data.items.map((customer) => (
                    <li key={customer.customerId}>
                      <LinkRow
                        to={`/creator-hub/business/customers/${encodeURIComponent(customer.customerId)}${search}`}
                        leading={<Avatar name={customer.displayName} />}
                        title={customer.displayName}
                        detail={<span>{formatMomentDate(customer.lastPurchaseAt, LOCALE)}</span>}
                        trailing={<span className="flex flex-col items-end">{customer.paidToYou.map((line) => <span key={line.currency}>{amount(line.amount, line)}</span>)}</span>}
                      />
                    </li>
                  ))}
                </ul>
              ) : (
                <div aria-hidden="true">{[0, 1, 2].map((row) => <Skeleton key={row} className="my-3 h-8 w-full" />)}</div>
              )}
            </section>
          )}
        </>
      )}
    </Panel>
  );
}
