import React from 'react';
import { Link } from 'react-router-dom';
import { useAllBusinessPasses, useBusinessOverview } from '../../../hooks/useCreatorBusiness';
import { hubBusiness } from '../../copy/hubBusiness';
import type { OverviewResponse } from '../../../types/creatorBusiness';
import { Figure, Figures, Notice, Panel, Skeleton } from '../../ui';
import { PASSES_OPEN } from '../nav';
import { BusinessPage } from './BusinessPage';
import { formatCount, nextStep } from './businessFormat';
import { EarningsInfo, EarningsPanel } from './EarningsPanel';
import { FunnelPanel } from './FunnelPanel';
import { NextStep, NoPass } from './NextStepPanel';
import { SellingReadiness } from './SellingReadiness';
import { SalesOffNotice } from './shared';
import { TopPasses, TopSources } from './TopLists';
import { useBusinessScope, type BusinessScope } from './useBusinessScope';
import { useReadinessReturn } from './useReadinessReturn';

const words = hubBusiness.overview;

/** The people behind the earnings. */
function People({ data, scope, comparison }: { data: OverviewResponse; scope: BusinessScope; comparison: string | null }) {
  const { totals, previous, holdersNow } = data;
  return (
    <Panel>
      <Figures className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4">
        <Figure
          label={words.purchases}
          value={formatCount(totals.purchases)}
          detail={(
            <span className="flex flex-wrap gap-x-4">
              {/* One purchase may be of several passes. */}
              {totals.units !== totals.purchases && <span>{words.passesSold(totals.units)}</span>}
              {previous && comparison && <span>{hubBusiness.inDaysBefore(formatCount(previous.purchases), comparison)}</span>}
            </span>
          )}
        />
        <Figure label={words.customers} value={formatCount(totals.buyers)} detail={totals.buyers > 0 && words.newAndReturning(totals.newBuyers, totals.returningBuyers)} />
        <Figure label={words.holders} value={formatCount(holdersNow.activeHolders)} />
        <Figure
          label={words.neverOpened}
          value={formatCount(holdersNow.neverOpened)}
          detail={holdersNow.neverOpened > 0 && (
            <Link to={`/creator-hub/business/customers${scope.linkSearch({ period: 'all', opened: 'never' })}`} className="relative rounded text-st-fg underline underline-offset-2 coarse:before:absolute coarse:before:-inset-3 coarse:before:content-['']">{words.seeWho}</Link>
          )}
        />
      </Figures>
    </Panel>
  );
}

const OverviewSkeleton = () => (
  <div aria-hidden="true" className="space-y-6">
    <Panel><Skeleton className="h-4 w-24" /><Skeleton className="mt-3 h-9 w-44" /><Skeleton className="mt-10 h-60" /></Panel>
    <Skeleton className="h-16 rounded-2xl" />
    <Skeleton className="h-28 rounded-2xl" />
  </div>
);

/** What passes earned, then what to do next, then who bought and where they came from. */
export default function OverviewPage() {
  const scope = useBusinessScope();
  const failure = useReadinessReturn();
  const overview = useBusinessOverview(scope.apiParams, { enabled: PASSES_OPEN });
  const passes = useAllBusinessPasses(scope.apiParams, { enabled: PASSES_OPEN });
  const search = scope.linkSearch();
  const { channelId } = scope.scope;

  return (
    <BusinessPage title={hubBusiness.title} scope={scope} query={overview} what={words.failed} tools={failure && <Notice tone="danger">{failure}</Notice>} skeleton={<OverviewSkeleton />}>
      {(data) => {
        const off = !data.salesEnabled && <SalesOffNotice reason={data.salesDisabledReason} />;
        if (data.scope.passCount === 0) return <>{off}<NoPass /><SellingReadiness channelId={channelId} hasPass={false} /></>;
        // All time has nothing before it to compare with.
        const comparison = data.previous ? scope.period.comparisonLabel : null;
        const step = data.totals.purchases === 0 && passes.data ? nextStep(passes.data.items) : null;
        return (
          <>
            {off}
            <EarningsPanel
              totals={data.totals}
              previous={data.previous}
              comparison={comparison}
              daily={data.daily}
              granularity={data.granularity}
              info={<EarningsInfo definitions={data.definitions} search={search} />}
            />
            <SellingReadiness channelId={channelId} hasPass />
            {/* A draft to finish is already one of the steps above. */}
            {step && step.kind !== 'draft' && <NextStep step={step} search={search} />}
            <People data={data} scope={scope} comparison={comparison} />
            <div className="grid items-start gap-6 lg:grid-cols-2">
              <TopPasses scope={scope} query={passes} />
              <TopSources scope={scope} />
            </div>
            <FunnelPanel funnel={data.funnel} />
          </>
        );
      }}
    </BusinessPage>
  );
}
