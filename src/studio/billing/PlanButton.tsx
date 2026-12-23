import React from 'react';
import { ManageBillingButton } from '../../components/pages/CTREngine/components/billing/ManageBillingButton';
import { startPlanSignUp } from '../../components/pages/CTREngine/components/billing/billingActions';
import type { BillingInterval, SubscriptionPlan, SubscriptionTrial } from '../../types/subscription';
import { STUDIO_SIGN_UP_PATH } from '../../utils/studioAuth';
import { billing } from '../copy/billing';
import { Button, ButtonLink } from '../ui';
import type { PlanStep } from './plans';
import { UpgradeButton } from './UpgradeButton';
import type { Checkout } from './useCheckout';

export const PRICING_PATH = '/ai-thumbnails/pricing';

export interface PlanButtonProps {
  plan: SubscriptionPlan;
  step: PlanStep;
  interval: BillingInterval;
  trial: SubscriptionTrial | null;
  /** The account's own plan, on another billing period. */
  isCurrent: boolean;
  featured: boolean;
  returnPath?: string;
  checkout: Checkout;
}

/** The one button of a plan: what it does depends on who looks (see `planStep`). */
export function PlanButton({ plan, step, interval, trial, isCurrent, featured, returnPath, checkout }: PlanButtonProps) {
  const variant = featured ? 'primary' : 'secondary';
  // The trial buttons read the same on every plan: their name read aloud says which one.
  const label = trial ? billing.trial.action(trial.days) : billing.pricing.start(plan.name);
  const name = trial ? billing.trial.actionOf(trial.days, plan.name) : undefined;
  if (step === 'sign-up') return (
    // An account first, on the sign-up page (never a dialog); this plan's checkout opens right after.
    <ButtonLink
      block
      variant={variant}
      to={STUDIO_SIGN_UP_PATH}
      aria-label={name}
      onClick={() => startPlanSignUp({ planId: plan.id, interval, trial: Boolean(trial), returnPath }, PRICING_PATH)}
    >
      {label}
    </ButtonLink>
  );
  if (step === 'checkout') {
    const opening = checkout.opening === plan.id;
    return (
      <Button block variant={variant} loading={opening} disabled={checkout.opening !== null} aria-label={name} onClick={() => void checkout.startPlan(plan.id, interval, Boolean(trial))}>
        {label}
      </Button>
    );
  }
  if (step === 'upgrade') return <UpgradeButton plan={plan} interval={interval} variant={variant} returnPath={returnPath} />;
  if (step === 'current') return <ManageBillingButton block variant="secondary" returnPath={returnPath} />;
  return (
    <ManageBillingButton
      block
      variant="secondary"
      label={isCurrent ? billing.pricing.switchToInterval[interval] : billing.pricing.switchTo(plan.name)}
      returnPath={returnPath}
    />
  );
}
