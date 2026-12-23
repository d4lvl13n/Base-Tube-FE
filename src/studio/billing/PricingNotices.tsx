import React from 'react';
import type { PlanIntentNotice } from '../../components/pages/CTREngine/auth/AIThumbnailsAuthContinue';
import { ManageBillingButton } from '../../components/pages/CTREngine/components/billing/ManageBillingButton';
import { billing } from '../copy/billing';
import { Notice } from '../ui';
import { BillingProblem } from './BillingProblem';
import type { Checkout } from './useCheckout';

/** What happened just before this page, or just after a click on it. */
export function PricingNotices({ cancelled, notice, checkout, returnPath }: { cancelled: boolean; notice: PlanIntentNotice | null; checkout: Checkout; returnPath?: string }) {
  const { problem, planExists } = checkout;
  if (planExists) return (
    <Notice tone="warning" role="alert" action={<ManageBillingButton size="sm" returnPath={returnPath} />}>{billing.pricing.exists}</Notice>
  );
  if (problem) return <BillingProblem problem={problem} />;
  if (notice) return (
    <Notice tone="warning" role="alert">
      {notice.planNotice === 'no-trial' ? billing.pricing.noTrial : billing.pricing.pickAgain(notice.message)}
    </Notice>
  );
  if (cancelled) return <Notice role="status">{billing.pricing.cancelled}</Notice>;
  return null;
}
