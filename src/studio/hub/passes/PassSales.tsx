import React from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import type { PassDetailResponse } from '../../../types/creatorBusiness';
import { hubBusiness } from '../../copy/hubBusiness';
import { hubPasses } from '../../copy/hubPasses';
import { ButtonLink, cn, Figure, Figures, Notice, Panel, Skeleton } from '../../ui';
import { formatCount } from '../business/businessFormat';
import { EarningsInfo, EarningsPanel } from '../business/EarningsPanel';
import { PeriodFilter, ScopedError, StaleNotice } from '../business/shared';
import type { BusinessScope } from '../business/useBusinessScope';
import { PassReach } from './PassReach';

const words = hubPasses.sales;
const labels = hubBusiness.overview;
const BUSINESS = '/creator-hub/business';

/** The people behind the earnings of one pass. */
function People({ sales, scope, comparison }: { sales: PassDetailResponse; scope: BusinessScope; comparison: string | null }) {
  const { pass, totals, previous, holdersNow } = sales;
  // Whoever never opened it may have bought it long before the chosen days.
  const neverOpened = `${BUSINESS}/customers${scope.linkSearch({ pass: pass.passId, period: 'all', from: null, to: null, opened: 'never' })}`;
  return (
    <Panel>
      <Figures className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
        <Figure
          label={labels.purchases}
          value={formatCount(totals.purchases)}
          detail={(
            <span className="flex flex-wrap gap-x-4">
              {/* One purchase may be of several passes. */}
              {totals.units !== totals.purchases && <span>{labels.passesSold(totals.units)}</span>}
              {previous && comparison && <span>{hubBusiness.inDaysBefore(formatCount(previous.purchases), comparison)}</span>}
            </span>
          )}
        />
        <Figure label={labels.customers} value={formatCount(totals.buyers)} detail={totals.buyers > 0 && labels.newAndReturning(totals.newBuyers, totals.returningBuyers)} />
        <Figure
          label={labels.holders}
          info={words.holdersInfo}
          value={formatCount(holdersNow.activeHolders)}
          detail={holdersNow.neverOpened > 0 && (
            <Link to={neverOpened} className="relative rounded text-st-fg underline underline-offset-2 coarse:before:absolute coarse:before:-inset-3 coarse:before:content-['']">{words.neverOpened(holdersNow.neverOpened)}</Link>
          )}
        />
      </Figures>
    </Panel>
  );
}

export interface PassSalesProps {
  passId: string;
  scope: BusinessScope;
  query: UseQueryResult<PassDetailResponse, unknown>;
  /** The answer, once it is about this pass. */
  sales?: PassDetailResponse;
}

/** What one pass brought in the chosen days: its earnings, who bought it, where they came from. */
export function PassSales({ passId, scope, query, sales }: PassSalesProps) {
  const { isError, isFetching, isPlaceholderData } = query;
  const retry = () => void query.refetch();
  const search = scope.linkSearch({ pass: passId });
  // All time has nothing before it to compare with.
  const comparison = sales?.previous ? scope.period.comparisonLabel : null;
  // Nobody bought it in these days although they could: the next step is to share its link.
  const unsold = sales?.totals.purchases === 0 && sales.pass.purchaseBlock.canPurchase;
  return (
    <section aria-labelledby="pass-sales" className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="pass-sales" className="text-title font-semibold text-st-fg">{words.title}</h2>
        <div className="flex flex-wrap items-center gap-2">
          {unsold
            ? <ButtonLink variant="ghost" to={`${BUSINESS}/sources${scope.linkSearch()}#tag-links`}>{hubBusiness.next.tagLinks}</ButtonLink>
            : <ButtonLink variant="ghost" to={`${BUSINESS}/customers${search}`}>{words.customers}</ButtonLink>}
          <PeriodFilter scope={scope} range={sales?.range} />
        </div>
      </header>
      {scope.period.error && <Notice tone="warning" title={scope.period.error}>{hubBusiness.period.defaultShown}</Notice>}
      {!sales ? (
        isError
          ? <ScopedError error={query.error} onRetry={retry} retrying={isFetching} scope={scope} what={words.what} />
          : <Skeleton className="h-96 w-full rounded-2xl" />
      ) : (
        <>
          {isError && <StaleNotice onRetry={retry} retrying={isFetching} />}
          <div aria-busy={isFetching} className={cn('space-y-4 transition-opacity duration-150', isPlaceholderData && 'opacity-60')}>
            <EarningsPanel
              totals={sales.totals}
              previous={sales.previous}
              comparison={comparison}
              daily={sales.daily}
              granularity={sales.granularity}
              info={<EarningsInfo definitions={sales.definitions} search={scope.linkSearch()} />}
            />
            <People sales={sales} scope={scope} comparison={comparison} />
            <PassReach funnel={sales.funnel} sources={sales.sources.sources} />
          </div>
        </>
      )}
    </section>
  );
}
