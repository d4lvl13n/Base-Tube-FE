import type { BillingInterval, MySubscription, SubscriptionCatalog, SubscriptionPlan, SubscriptionTrial } from '../../types/subscription';
import { catalogTrial, entryPlan, hasLivePlan } from '../../hooks/useSubscription';
import { formatPlanMoney } from '../../utils/money';
import { billing } from '../copy/billing';

/** "$24/month", "$199/year". */
export function planPriceText(plan: SubscriptionPlan, interval: BillingInterval): string {
  const price = plan.prices[interval];
  return `${formatPlanMoney(price.amountCents, price.currency)}${billing.perInterval[interval]}`;
}

/** How many new thumbnails these credits make at most; null while the price of one is unknown. */
export const thumbnailsFrom = (credits: number, perThumbnail: number | null | undefined): number | null =>
  Number.isFinite(credits) && credits >= 0 && perThumbnail && perThumbnail > 0 ? Math.floor(credits / perThumbnail) : null;

/** The yearly saving to show beside "Yearly", as the server computed it; null when there is none. */
export function yearlySavingText(plans: SubscriptionPlan[]): string | null {
  const savings = plans.map((plan) => plan.prices.year.savingsPercent || 0);
  const best = Math.max(0, ...savings);
  if (!best) return null;
  return new Set(savings).size > 1 ? billing.pricing.saveUpTo(best) : billing.pricing.save(best);
}

/** The plan the account pays for, when the catalog still has it. */
export const currentPlan = (catalog: SubscriptionCatalog, me: MySubscription | null | undefined): SubscriptionPlan | null =>
  hasLivePlan(me) ? catalog.plans.find((plan) => plan.id === me!.subscription!.planId) ?? null : null;

/** The free trial checkout adds: for a visitor, and for an account that never had a plan (the server decides). */
export const trialFor = (catalog: SubscriptionCatalog, me: MySubscription | null | undefined, signedIn: boolean): SubscriptionTrial | null =>
  !signedIn || (me?.trialEligible === true && me.canSubscribe && !hasLivePlan(me)) ? catalogTrial(catalog) : null;

/** What a plan's one button does for whoever looks at it. */
export type PlanStep =
  /** A visitor: an account first, this plan's checkout right after. */
  | 'sign-up'
  /** An account without a plan: checkout. */
  | 'checkout'
  /** The account's own plan. */
  | 'current'
  /** A bigger plan, paid at the same rhythm: upgraded in place, for the charge on the button. */
  | 'upgrade'
  /** Everything else (a smaller plan, another rhythm) is changed in Stripe's billing page. */
  | 'switch';

export function planStep(plan: SubscriptionPlan, { catalog, me, signedIn, interval }: {
  catalog: SubscriptionCatalog;
  me: MySubscription | null | undefined;
  signedIn: boolean;
  interval: BillingInterval;
}): PlanStep {
  if (!signedIn) return 'sign-up';
  if (!hasLivePlan(me)) return 'checkout';
  const current = currentPlan(catalog, me);
  // An upgrade in place keeps the rhythm the account already pays at.
  if (!current || me!.subscription!.interval !== interval) return 'switch';
  if (plan.id === current.id) return 'current';
  return plan.rank > current.rank ? 'upgrade' : 'switch';
}

/** The one filled button of the page: the free start, the next plan up, else the smallest plan. */
export function featuredChoice(catalog: SubscriptionCatalog, { me, signedIn }: { me: MySubscription | null | undefined; signedIn: boolean }): string | null {
  if (!signedIn && welcomeStart(catalog)) return 'free';
  if (hasLivePlan(me)) return me!.upgradeTo ?? null;
  return entryPlan(catalog)?.id ?? null;
}

/** The one-off credits of a new account, when the server gives any. */
export const welcomeStart = (catalog: SubscriptionCatalog) =>
  catalog.welcome && catalog.welcome.credits > 0 && catalog.welcome.days > 0 ? catalog.welcome : null;

/**
 * What a plan adds, in the Studio's words. The server's lines are shown as they come,
 * except the few it still writes with old words, and the channel styles, which each
 * column already counts.
 */
export function planExtras(plan: SubscriptionPlan): string[] {
  return plan.highlights
    .filter((line) => !/^\d+ channel (?:profile|style)s?\b/i.test(line))
    .map((line) => billing.pricing.words[line] ?? line);
}
