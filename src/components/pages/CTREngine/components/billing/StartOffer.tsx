// The public welcome grant leads to Studio without payment. A legacy catalog
// may still contain a Stripe trial. A paid plan is always labeled with its price.
import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import {
  catalogTrial,
  entryPlan,
  trialButtonLabel,
  trialTermsText,
  useMySubscription,
  useSubscriptionPlans,
} from '../../../../../hooks/useSubscription';
import { useStudioAccountState } from '../../../../../hooks/useStudioAccount';
import type { MySubscription, SubscriptionCatalog, SubscriptionPlan, SubscriptionTrial } from '../../../../../types/subscription';
import { STUDIO_SIGN_UP_PATH } from '../../../../../utils/studioAuth';
import { startPlanSignUp } from './billingActions';
import { PlanCheckoutButton } from './PlanCheckoutButton';
import { planPriceText, startPlanLabel, thumbnailAllowanceText } from './PlanChoices';

export const STUDIO_HOME_PATH = '/ai-thumbnails/projects';
const PRICING_PATH = '/ai-thumbnails/pricing';

export type StartOffer =
  | { kind: 'loading' }
  | { kind: 'welcome'; offer: NonNullable<SubscriptionCatalog['welcome']> }
  /** The plans (or the account's plan) did not load: the pricing page instead. */
  | { kind: 'unavailable' }
  | { kind: 'trial'; plan: SubscriptionPlan; trial: SubscriptionTrial; signedIn: boolean }
  | { kind: 'plan'; plan: SubscriptionPlan; signedIn: boolean; generationCredits: number }
  /** The account has a plan (or one waiting on a payment): its Studio. */
  | { kind: 'studio' };

/** What the start button offers, from what is known so far. */
export function startOffer({
  catalog,
  catalogFailed = false,
  signedIn,
  me,
  meFailed = false,
}: {
  catalog: SubscriptionCatalog | null | undefined;
  catalogFailed?: boolean;
  signedIn: boolean;
  me?: MySubscription | null;
  meFailed?: boolean;
}): StartOffer {
  if (catalog?.welcome?.credits && catalog.welcome.days > 0) {
    return signedIn ? { kind: 'studio' } : { kind: 'welcome', offer: catalog.welcome };
  }
  if (signedIn && !me && !meFailed) return { kind: 'loading' };
  if (signedIn && me && !me.canSubscribe) return { kind: 'studio' };
  if (!catalog) return catalogFailed ? { kind: 'unavailable' } : { kind: 'loading' };
  const plan = entryPlan(catalog);
  if (!plan || (signedIn && !me)) return { kind: 'unavailable' };
  const trial = catalogTrial(catalog);
  if (trial && (!signedIn || me?.trialEligible === true)) return { kind: 'trial', plan, trial, signedIn };
  return { kind: 'plan', plan, signedIn, generationCredits: catalog.videoBreakdown.conceptCredits };
}

/** The start offer for whoever is on the page. */
export function useStartOffer(): StartOffer {
  const { account, resolved } = useStudioAccountState();
  const signedIn = account !== 'anonymous';
  const plans = useSubscriptionPlans();
  const me = useMySubscription();
  if (!resolved) return { kind: 'loading' };
  return startOffer({
    catalog: plans.data,
    catalogFailed: Boolean(plans.error),
    signedIn,
    me: me.data,
    meFailed: Boolean(me.error),
  });
}

/** The line under the start button: the trial's terms, or the plan's price. */
export function startOfferTerms(offer: StartOffer): string | null {
  if (offer.kind === 'welcome') return `${offer.offer.credits} free credits for ${offer.offer.days} days · No card required`;
  if (offer.kind === 'trial') return trialTermsText(offer.trial);
  if (offer.kind === 'plan')
    return `${offer.plan.name}: ${thumbnailAllowanceText(offer.plan.creditsPerMonth, offer.generationCredits)} for ${planPriceText(offer.plan, 'month')} · Cancel any time`;
  return null;
}

export const startButtonClass =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-[#fa7517] px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-[#fa7517]/25 transition-colors hover:bg-[#fb8a3c] disabled:cursor-not-allowed disabled:opacity-60';

export function StartOfferButton({
  offer,
  short = false,
  className = startButtonClass,
}: {
  offer: StartOffer;
  /** The header's short form: "Start free trial", else the pricing page or the Studio. */
  short?: boolean;
  className?: string;
}) {
  const location = useLocation();

  if (offer.kind === 'loading')
    return (
      <button type="button" disabled aria-busy="true" className={className}>
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        Loading plans…
      </button>
    );
  if (offer.kind === 'welcome') return <Link to={STUDIO_SIGN_UP_PATH + '?start=free'} className={className}>
    {short ? 'Start free' : 'Create my first thumbnail'}
  </Link>;
  if (offer.kind === 'studio')
    return (
      <Link to={STUDIO_HOME_PATH} className={className}>
        Open the Studio
      </Link>
    );
  if (offer.kind === 'unavailable' || (short && offer.kind === 'plan'))
    return (
      <Link to={PRICING_PATH} className={className}>
        See plans
      </Link>
    );

  const { plan } = offer;
  const trial = offer.kind === 'trial' ? offer.trial : null;
  const label = trial ? (short ? 'Start free trial' : trialButtonLabel(trial)) : startPlanLabel(plan, 'month');
  if (offer.signedIn) return <PlanCheckoutButton trial={Boolean(trial)} planId={plan.id} label={label} context={{}} className={className} />;
  return (
    <Link
      to={STUDIO_SIGN_UP_PATH}
      onClick={() => startPlanSignUp({ planId: plan.id, interval: 'month', trial: Boolean(trial) }, location.pathname + location.search)}
      className={className}
    >
      {label}
    </Link>
  );
}

export default StartOfferButton;
