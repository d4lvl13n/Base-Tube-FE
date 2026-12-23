import { catalogTrial, entryPlan, trialTermsText } from '../../../../../hooks/useSubscription';
import { billing } from '../../../../../studio/copy/billing';
import { planPriceText } from '../../../../../studio/billing/plans';
import type { MySubscription, SubscriptionCatalog, SubscriptionPlan, SubscriptionTrial } from '../../../../../types/subscription';
import { thumbnailAllowanceText } from '../../../../../utils/subscriptionPricing';

export const STUDIO_HOME_PATH = '/ai-thumbnails/projects';

export type StartOffer =
  | { kind: 'loading' }
  | { kind: 'welcome'; offer: NonNullable<SubscriptionCatalog['welcome']> }
  /** The plans (or the account's plan) did not load: the pricing page instead. */
  | { kind: 'unavailable' }
  | { kind: 'trial'; plan: SubscriptionPlan; trial: SubscriptionTrial; signedIn: boolean }
  | { kind: 'plan'; plan: SubscriptionPlan; signedIn: boolean; generationCredits: number }
  /** The account has a plan (or one waiting on a payment): its Studio. */
  | { kind: 'studio' };

/** What the landing page's start button offers, from what is known so far. */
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

/** The line under the start button: the trial's terms, or the plan's price. */
export function startOfferTerms(offer: StartOffer): string | null {
  if (offer.kind === 'welcome') return billing.start.welcome(offer.offer.credits, offer.offer.days);
  if (offer.kind === 'trial') return trialTermsText(offer.trial);
  if (offer.kind === 'plan')
    return billing.start.plan(offer.plan.name, thumbnailAllowanceText(offer.plan.creditsPerMonth, offer.generationCredits), planPriceText(offer.plan, 'month'));
  return null;
}
