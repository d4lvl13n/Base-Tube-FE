import { goToBillingPortal } from '../../components/pages/CTREngine/components/billing/billingActions';
import { billing } from '../copy/billing';
import { useLeave } from './useLeave';

/** One click to Stripe's billing page: card, invoices, another plan, cancel. */
export function useBillingPortal(returnPath?: string) {
  const { leaving, problem, leave } = useLeave();
  return {
    opening: leaving !== null,
    problem,
    open: () => leave('portal', { go: () => goToBillingPortal(returnPath), failed: billing.portal.failed, unavailable: billing.portal.unavailable }),
  };
}
