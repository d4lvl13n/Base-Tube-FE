import React, { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import type { PlanIntentNotice } from '../../components/pages/CTREngine/auth/AIThumbnailsAuthContinue';
import { TechnicalErrorDetail } from '../../components/common/TechnicalErrorDetail';
import useCTREngine from '../../hooks/useCTREngine';
import { useStudioAccountState } from '../../hooks/useStudioAccount';
import { useStudioPricing } from '../../hooks/useStudioCapabilities';
import { hasLivePlan, useMySubscription, useSubscriptionPlans } from '../../hooks/useSubscription';
import type { BillingInterval, SubscriptionCatalog } from '../../types/subscription';
import { plainApiError } from '../../utils/plainApiError';
import { readPendingPaidAction, studioReturnDestination } from '../../utils/studioDraft';
import { billing } from '../copy/billing';
import { LoadError, Page, PageHeader, Segmented, Skeleton } from '../ui';
import { useUrlState } from '../useUrlState';
import { PackSection } from './PackSection';
import { PlanGrid, PlanGridSkeleton } from './PlanGrid';
import { trialFor, yearlySavingText } from './plans';
import { PricingNotices } from './PricingNotices';
import { useCheckout } from './useCheckout';

const { pricing: words } = billing;

/** Plans side by side, then credit packs as the smaller choice. */
export function PricingView() {
  const access = useCTREngine();
  const { account, resolved } = useStudioAccountState();
  const signedIn = account !== 'anonymous';
  const [params] = useSearchParams();
  // Opened from another Studio screen (`?return=`): Stripe brings the creator back there,
  // where the priced action that was waiting is offered again.
  const [returnPath] = useState(() => studioReturnDestination(params.get('return')));
  const [pendingAction] = useState(() => (returnPath ? readPendingPaidAction(returnPath) : null));
  // The plan chosen before the sign-up could not open its checkout. Kept here: changing the
  // billing period replaces the address and what came with it.
  const location = useLocation();
  const [notice] = useState(() => {
    const state = location.state as PlanIntentNotice | null;
    return state?.planNotice ? state : null;
  });
  const plans = useSubscriptionPlans();
  const me = useMySubscription();
  const pricing = useStudioPricing() ?? (access.usageAccess?.mode === 'credits' ? access.usageAccess.pricing : null);
  const availableCredits = access.usageAccess?.mode === 'credits' ? access.usageAccess.creditInfo.available : null;
  const checkout = useCheckout({ returnPath, pendingAction, availableCredits });

  const catalog = plans.data;
  const live = hasLivePlan(me.data);
  // A subscriber starts on the period they pay at.
  const [picked, pick] = useUrlState<BillingInterval>('billing', live ? me.data!.subscription!.interval : 'month', ['month', 'year']);
  const known = resolved && !plans.isPending && !(signedIn && me.isPending);
  const trial = catalog && known ? trialFor(catalog, me.data, signedIn) : null;
  // The free trial is monthly on every plan.
  const interval = trial ? 'month' : picked;
  const saving = catalog ? yearlySavingText(catalog.plans) : null;
  const problem = plans.error ? plainApiError(plans.error, words.failed) : null;

  return (
    <Page width="wide" className="max-w-6xl pb-10">
      <PageHeader
        title={words.title}
        actions={!known ? <Skeleton className="h-9 w-56 rounded-lg coarse:h-11" /> : catalog && !trial && (
          <Segmented
            label={words.interval}
            value={interval}
            onChange={(next) => pick(next)}
            options={[
              { value: 'month', label: words.month },
              { value: 'year', label: saving ? <>{words.year} <span className="ml-1 font-normal text-st-fg-2">{saving}</span></> : words.year },
            ]}
          />
        )}
      />
      <div className="space-y-10">
        <section aria-label={words.plans} className="space-y-4">
          <PricingNotices cancelled={params.get('checkout') === 'cancelled'} notice={notice} checkout={checkout} returnPath={returnPath} />
          {trial && <p className="text-ui text-st-fg">{billing.trial.terms(trial.credits, trial.days)}</p>}
          {!known ? <PlanGridSkeleton /> : !catalog ? (
            <LoadError onRetry={() => void plans.refetch()} retrying={plans.isFetching}>
              {problem?.message ?? words.failed}
              <TechnicalErrorDetail detail={problem?.technical} className="text-st-fg-3" />
            </LoadError>
          ) : (
            <>
              <PlanGrid catalog={catalog} me={me.data} signedIn={signedIn} interval={interval} returnPath={returnPath} checkout={checkout} />
              <SmallPrint catalog={catalog} />
            </>
          )}
        </section>
        <PackSection signedIn={signedIn} perThumbnail={pricing?.ctr.generatePerConcept ?? catalog?.videoBreakdown.conceptCredits ?? null} checkout={checkout} />
        <Policies />
      </div>
    </Page>
  );
}

/** What "up to" means, and what happens to credits that are left. */
function SmallPrint({ catalog }: { catalog: SubscriptionCatalog }) {
  const { conceptCredits, editCredits, auditCredits } = catalog.videoBreakdown;
  return (
    <p className="text-ui-sm text-st-fg-2">
      {[billing.costs(conceptCredits, editCredits, auditCredits), words.rollover(catalog.rolloverMonths), words.cancelAnyTime].join(' ')}
    </p>
  );
}

function Policies() {
  return (
    <footer className="flex flex-wrap items-center gap-x-5 gap-y-2 text-ui-xs text-st-fg-3">
      <span>{billing.stripe}</span>
      <nav aria-label={words.policies} className="flex gap-x-5">
        {([['/terms', words.terms], ['/privacy', words.privacy], ['/refund', words.refunds]] as const).map(([to, label]) => (
          <Link key={to} to={to} className="rounded py-1 transition-colors duration-150 hover:text-st-fg coarse:py-3">{label}</Link>
        ))}
      </nav>
    </footer>
  );
}
