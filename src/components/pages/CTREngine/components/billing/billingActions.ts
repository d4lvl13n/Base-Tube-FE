// Leaving for Stripe (plan checkout, pack checkout, customer portal) always
// remembers where to come back and which priced action was waiting.
import { billingErrorDetails, subscriptionsApi } from '../../../../../api/subscriptions';
import { creditsApi } from '../../../../../api/credits';
import type { BillingInterval, SubscriptionPlanId } from '../../../../../types/subscription';
import {
  rememberCreditsReturn,
  rememberPendingPaidAction,
  rememberPlanIntent,
  studioReturnDestination,
  type PendingPaidAction,
  type PlanIntent,
} from '../../../../../utils/studioDraft';
import { readStudioAuthOrigin, startStudioAuth } from '../../../../../utils/studioAuth';
import { plainApiError } from '../../../../../utils/plainApiError';
import { billing } from '../../../../../studio/copy/billing';
import { ga4ClientId, trackEvent } from '../../../../../utils/analytics';
import { rememberSubscriptionCheckout } from '../../../../../utils/subscriptionCheckoutReturn';

/** The current screen when it is one checkout may return to (only /ai-thumbnails pages). */
export function currentStudioReturnPath(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  return studioReturnDestination(window.location.pathname + window.location.search);
}

/** What to remember before the browser leaves for Stripe. */
export interface CheckoutContext {
  /** The screen to resume after success. Subscription checkout cancellation always opens pricing. */
  returnPath?: string;
  /** The priced action to offer again on that screen once the credits are there. */
  pendingAction?: PendingPaidAction | null;
  /** Available credits now: "your credits arrived" is said only once the balance is higher. */
  availableCredits?: number | null;
}

function rememberBeforeLeaving(context: CheckoutContext) {
  // Without a return screen, an older remembered screen or action must not come back.
  const path = context.returnPath ?? '';
  rememberCreditsReturn(path);
  rememberPendingPaidAction(path ? context.pendingAction : null, path, context.availableCredits);
}

/** One click: Stripe Checkout for a plan. Resolves false when there was no URL to go to. */
export async function goToPlanCheckout(planId: SubscriptionPlanId, interval: BillingInterval, context: CheckoutContext, trial = false): Promise<boolean> {
  const gaClientId = ga4ClientId();
  const session = await subscriptionsApi.createCheckout({
    planId,
    interval,
    // Never mark an old cached trial button as authorization for a paid session.
    ...(!trial ? { intent: 'paid' as const } : {}),
    ...(context.returnPath ? { returnPath: context.returnPath } : {}),
    ...(gaClientId ? { gaClientId } : {}),
  });
  if (!session?.url) return false;
  trackEvent('begin_checkout', { items: [{ item_id: planId, item_category: 'plan', item_variant: interval }] });
  rememberBeforeLeaving(context);
  rememberSubscriptionCheckout(context.returnPath);
  window.location.href = session.url;
  return true;
}

/** One click: Stripe Checkout for a credit pack. Resolves false when there was no URL to go to. */
export async function goToPackCheckout(packId: string, context: CheckoutContext): Promise<boolean> {
  const session = await creditsApi.createCheckout(packId, context.returnPath, ga4ClientId() ?? undefined);
  if (!session?.url) return false;
  trackEvent('begin_checkout', { items: [{ item_id: packId, item_category: 'credit_pack' }] });
  rememberBeforeLeaving(context);
  window.location.href = session.url;
  return true;
}

/** One click: Stripe's customer portal (card, invoices, change or cancel the plan). */
export async function goToBillingPortal(returnPath?: string): Promise<boolean> {
  const portal = await subscriptionsApi.createPortal(returnPath);
  if (!portal?.url) return false;
  window.location.href = portal.url;
  return true;
}

/**
 * A visitor clicked a plan button ("Start 7-day free trial", or a plan with its
 * price): the AI Thumbnails sign-up page (never a modal) comes next, and this
 * plan is remembered so the continue screen opens its checkout right after.
 */
export function startPlanSignUp(intent: PlanIntent, from: string) {
  startStudioAuth('sign-up', from);
  const origin = readStudioAuthOrigin()?.destination;
  rememberPlanIntent({ ...intent, returnPath: intent.returnPath ?? (origin?.startsWith('/ai-thumbnails/generate?draft=') ? origin : undefined) });
}

/** What the continue screen does once the plan remembered before the sign-up was tried. */
export type PlanIntentOutcome =
  /** The browser is leaving for Stripe Checkout. */
  | { kind: 'checkout' }
  /** The account already has a plan: go on to the page the visitor came from. */
  | { kind: 'has-plan' }
  /** The button promised a free trial this account cannot have (it had a plan before). */
  | { kind: 'no-trial' }
  /** Checkout did not open. */
  | { kind: 'failed'; message: string };

/**
 * After the sign-up: Stripe Checkout for the remembered plan, at once (the
 * click was the intent; Checkout is the confirmation page). A trial button
 * never leads to a paid checkout: an account that cannot have the trial is
 * told so on the pricing page instead.
 */
export async function resumePlanIntent(intent: PlanIntent): Promise<PlanIntentOutcome> {
  try {
    const me = await subscriptionsApi.getMe();
    if (!me.canSubscribe) return { kind: 'has-plan' };
    if (intent.trial) return { kind: 'no-trial' };
    const interval = intent.interval;
    if (await goToPlanCheckout(intent.planId, interval, { returnPath: intent.returnPath })) return { kind: 'checkout' };
    return { kind: 'failed', message: billing.checkoutUnavailable };
  } catch (failure) {
    if (billingErrorDetails(failure).code === 'SUBSCRIPTION_EXISTS') return { kind: 'has-plan' };
    return { kind: 'failed', message: plainApiError(failure, billing.checkoutFailed).message };
  }
}
