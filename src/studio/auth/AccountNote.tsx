import React from 'react';
import { Check } from 'lucide-react';
import { useSubscriptionPlans } from '../../hooks/useSubscription';
import { useWelcomeOffer } from '../../hooks/useWelcomeOffer';
import type { PlanIntent } from '../../utils/studioDraft';
import { planPriceText } from '../billing/plans';
import { auth } from '../copy/auth';

/**
 * One line under the title: the checkout that opens right after when a plan button led here,
 * else (on a sign-up) the welcome credits, only while the server offers them.
 */
export function AccountNote({ plan: intent, gift = false }: { plan: PlanIntent | null; gift?: boolean }) {
  const offer = useWelcomeOffer();
  const plans = useSubscriptionPlans(Boolean(intent));
  if (intent) {
    const plan = plans.data?.plans.find(({ id }) => id === intent.planId);
    return plan ? <p>{auth.nextCheckout(plan.name, planPriceText(plan, intent.interval))}</p> : null;
  }
  if (!gift || offer.credits === null) return null;
  return <p>{offer.givenOut ? auth.givenOut : auth.gift(offer.credits, offer.validDays)}</p>;
}

/** The idea typed before signing up is kept: the person will find it again. */
export const SavedIdea = ({ title }: { title: string }) => (
  <div role="status" className="mb-6 flex items-center gap-2.5 rounded-lg bg-st-fill px-3 py-2.5 text-ui-sm">
    <Check aria-hidden="true" className="size-4 shrink-0 text-st-success-fg" />
    <span className="shrink-0 font-medium text-st-fg">{auth.ideaSaved}</span>
    <span className="truncate text-st-fg-2">{auth.idea(title)}</span>
  </div>
);
