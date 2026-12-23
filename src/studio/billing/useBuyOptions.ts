import { useState } from 'react';
import type { CheckoutContext } from '../../components/pages/CTREngine/components/billing/billingActions';
import { entryPlan, hasLivePlan, useMySubscription, useSubscriptionPlans } from '../../hooks/useSubscription';
import type { MySubscription } from '../../types/subscription';
import { formatPlanMoney } from '../../utils/money';
import { billing } from '../copy/billing';
import { planPriceText, trialFor } from './plans';
import { useCheckout } from './useCheckout';
import { usePacks } from './usePacks';
import { useUpgrade } from './useUpgrade';

/** What can be picked: a pack, or the one monthly offer that fits the account. */
type Kind = 'pack' | 'trial' | 'plan' | 'upgrade';

/**
 * What the "Get more credits" dialog offers. Packs for everyone; for an account without a
 * plan, the smallest one (free at first when it never had any); for a subscriber, the next
 * plan up. When the account's plan cannot be read, packs only.
 */
export function useBuyOptions(context: CheckoutContext, onUpgraded: (me: MySubscription) => void) {
  const me = useMySubscription().data;
  const catalog = useSubscriptionPlans().data;
  const packs = usePacks();
  const checkout = useCheckout(context);
  const live = hasLivePlan(me);
  const offered = catalog && me?.canSubscribe ? entryPlan(catalog) : null;
  const trial = catalog && offered ? trialFor(catalog, me, true) : null;
  const nextPlan = live && me?.upgradeTo ? catalog?.plans.find((plan) => plan.id === me.upgradeTo) ?? null : null;
  const upgrade = useUpgrade(nextPlan?.id ?? null, onUpgraded);

  const [wanted, pick] = useState<Kind>('pack');
  const possible: Record<Kind, boolean> = {
    pack: true,
    trial: Boolean(trial),
    plan: Boolean(offered) && !trial,
    upgrade: Boolean(nextPlan) && !upgrade.unavailable,
  };
  const picked: Kind = possible[wanted] ? wanted : 'pack';

  /** The one button: exactly what it does and what it costs. Null while there is nothing to buy. */
  const buy = (): { label: string; run: () => void; ready: boolean } | null => {
    if (picked === 'trial' && trial && offered) return { label: billing.trial.action(trial.days), ready: true, run: () => void checkout.startPlan(offered.id, 'month', true) };
    if (picked === 'plan' && offered) return { label: billing.dialog.startPlan(offered.name, planPriceText(offered, 'month')), ready: true, run: () => void checkout.startPlan(offered.id, 'month', false) };
    if (picked === 'upgrade' && nextPlan) return {
      label: upgrade.ready ? billing.upgrade.toAndPay(nextPlan.name, upgrade.charge) : billing.upgrade.to(nextPlan.name),
      ready: upgrade.ready,
      run: () => void upgrade.run(),
    };
    const { selected } = packs;
    return selected && { label: billing.packs.buy(selected.credits, formatPlanMoney(selected.priceCents, selected.currency)), ready: true, run: () => void checkout.buyPack(selected.id) };
  };

  return {
    packs,
    checkout,
    upgrade,
    /** The smallest plan, for an account without one. */
    offered,
    trial,
    nextPlan,
    /** The rhythm the account pays at: an upgrade keeps it. */
    interval: me?.subscription?.interval ?? 'month' as const,
    picked,
    pick,
    buy: buy(),
    /** Stripe is opening, or the upgrade is being paid, or was: the dialog is leaving. */
    busy: checkout.opening !== null || upgrade.busy || upgrade.done !== null,
    costs: catalog?.videoBreakdown ?? null,
  };
}
export type BuyOptions = ReturnType<typeof useBuyOptions>;
