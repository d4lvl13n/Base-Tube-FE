import { hasLivePlan, shortDate } from '../../hooks/useSubscription';
import type { AccountSubscription, MySubscription } from '../../types/subscription';
import { formatPlanMoney } from '../../utils/money';
import { planCredits as text } from '../copy/settings';

const passed = (iso: string, now: number) => Date.parse(iso) <= now;
const price = ({ amountCents, currency, interval }: AccountSubscription) => text.price(formatPlanMoney(amountCents, currency), interval);

/** The plan and its price: "Creator, $24 a month". */
export const planLine = (subscription: AccountSubscription) => `${subscription.planName}, ${price(subscription)}`;

/** What is not normal about a plan, in a few words. Null while it is simply active, or said by `planNotice`. */
export function planStatus(subscription: AccountSubscription, now = Date.now()): string | null {
  const end = shortDate(subscription.currentPeriodEnd, new Date(now));
  switch (subscription.status) {
    case 'active': return subscription.cancelAtPeriodEnd ? text.ends(end) : null;
    case 'canceled': return passed(subscription.currentPeriodEnd, now) ? text.endedOn(end) : text.ends(end);
    case 'incomplete': return text.waitingPayment;
    case 'incomplete_expired': return text.firstPaymentFailed;
    case 'paused': return text.paused;
    default: return null;
  }
}

/** What the creator must know about the money: a trial that will be charged, or a card that failed. */
export function planNotice(me: MySubscription): { tone: 'info' | 'danger'; message: string } | null {
  const { subscription } = me;
  if (!subscription) return null;
  if (subscription.status === 'past_due' || subscription.status === 'unpaid') return { tone: 'danger', message: text.paymentFailed };
  if (subscription.status !== 'trialing') return null;
  const end = shortDate(me.trialEndsAt || subscription.currentPeriodEnd);
  return {
    tone: 'info',
    message: subscription.cancelAtPeriodEnd ? text.trialCanceled(end) : text.trialEnds(end, price(subscription), subscription.planName),
  };
}

/** The next charge, when there is one. */
export function nextPayment(subscription: AccountSubscription): string | null {
  if (subscription.cancelAtPeriodEnd || !subscription.nextInvoiceAt || subscription.status === 'canceled') return null;
  return text.payment(formatPlanMoney(subscription.amountCents, subscription.currency), shortDate(subscription.nextInvoiceAt));
}

export interface CreditSource { label: string; amount: number; until: string }

/** Where the balance comes from, what expires first on top. Credits of a plan are listed by expiry. */
export function creditSources(me: MySubscription): CreditSource[] {
  const { subscription: plan, welcome, other } = me.credits;
  const label = me.subscription?.status === 'trialing' ? text.fromTrial : text.fromPlan(hasLivePlan(me) ? me.subscription!.planName : null);
  const lots = plan.lots.filter((lot) => lot.available > 0);
  return [
    ...(lots.length > 1 ? lots : [plan]).map(({ available, expiresAt }) => ({ label, amount: available, until: shortDate(expiresAt) })),
    { label: text.welcome, amount: welcome?.available ?? 0, until: shortDate(welcome?.expiresAt) },
    { label: text.packs, amount: other.available, until: '' },
  ].filter((source) => source.amount > 0);
}
