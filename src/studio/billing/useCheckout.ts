import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { billingErrorDetails } from '../../api/subscriptions';
import { goToPackCheckout, goToPlanCheckout, type CheckoutContext } from '../../components/pages/CTREngine/components/billing/billingActions';
import { useStudioAccount } from '../../hooks/useStudioAccount';
import { subscriptionKey } from '../../hooks/useSubscription';
import type { BillingInterval, SubscriptionPlanId } from '../../types/subscription';
import { billing } from '../copy/billing';
import { useLeave } from './useLeave';

const WORDS = { failed: billing.checkoutFailed, unavailable: billing.checkoutUnavailable };

/** One click to Stripe Checkout, for a plan or a pack: one at a time for the whole page. */
export function useCheckout(context: CheckoutContext) {
  const account = useStudioAccount();
  const client = useQueryClient();
  const { leaving, problem, leave } = useLeave();
  const [planExists, setPlanExists] = useState(false);
  return {
    /** The plan or the pack being opened. */
    opening: leaving,
    problem,
    /** The server says the account already has a plan (bought in another tab). */
    planExists,
    startPlan: (planId: SubscriptionPlanId, interval: BillingInterval, trial: boolean) => {
      setPlanExists(false);
      return leave(planId, {
        ...WORDS,
        go: () => goToPlanCheckout(planId, interval, context, trial),
        onFailure: (failure) => {
          if (billingErrorDetails(failure).code !== 'SUBSCRIPTION_EXISTS') return false;
          setPlanExists(true);
          // The page reads the plan again and shows it.
          void client.invalidateQueries({ queryKey: subscriptionKey(account) });
          return true;
        },
      });
    },
    buyPack: (packId: string) => {
      setPlanExists(false);
      return leave(`pack:${packId}`, { ...WORDS, go: () => goToPackCheckout(packId, context) });
    },
  };
}
export type Checkout = ReturnType<typeof useCheckout>;
