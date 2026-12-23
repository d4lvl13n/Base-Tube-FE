import React from 'react';
import { CircleCheck } from 'lucide-react';
import { ManageBillingButton } from '../../components/pages/CTREngine/components/billing/ManageBillingButton';
import type { BillingInterval, SubscriptionPlan } from '../../types/subscription';
import { billing } from '../copy/billing';
import { Button, Notice, type ButtonVariant } from '../ui';
import { BillingProblem } from './BillingProblem';
import { planPriceText } from './plans';
import { useUpgrade, type Upgrade } from './useUpgrade';

/** What to know after a click on an upgrade: a new amount, a refused card, a failure. */
export function UpgradeOutcome({ upgrade, returnPath }: { upgrade: Upgrade; returnPath?: string }) {
  if (upgrade.declined) return (
    <Notice tone="danger" action={<ManageBillingButton size="sm" label={billing.portal.billing} returnPath={returnPath} />}>
      {billing.upgrade.declined}
    </Notice>
  );
  if (upgrade.problem) return <BillingProblem problem={upgrade.problem} />;
  if (upgrade.changedTo) return <p role="status" className="text-ui-xs text-st-warning-fg">{billing.upgrade.changed(upgrade.changedTo)}</p>;
  return null;
}

/** An upgrade in place, on a plan's column. The button says what the click charges. */
export function UpgradeButton({ plan, interval, variant, returnPath }: { plan: SubscriptionPlan; interval: BillingInterval; variant: ButtonVariant; returnPath?: string }) {
  const upgrade = useUpgrade(plan.id);
  if (upgrade.done) return (
    <p role="status" className="flex min-h-9 items-center gap-2 text-ui-sm text-st-fg">
      <CircleCheck aria-hidden="true" className="size-4 shrink-0 text-st-success-fg" />
      {billing.upgrade.done(upgrade.done.subscription?.planName || plan.name)}
    </p>
  );
  if (upgrade.unavailable) return <BillingProblem problem={upgrade.unavailable} />;
  return (
    <div className="relative space-y-2">
      <Button variant={variant} block loading={upgrade.busy || !upgrade.ready} aria-label={upgrade.ready ? billing.upgrade.toAndPay(plan.name, upgrade.charge) : undefined} onClick={() => void upgrade.run()}>
        {upgrade.ready ? (
          <>
            {/* Three columns on a tablet leave no room for the whole sentence. */}
            <span className="md:max-xl:hidden">{billing.upgrade.payNow(upgrade.charge)}</span>
            <span className="hidden md:max-xl:inline">{billing.upgrade.payNowShort(upgrade.charge)}</span>
          </>
        ) : billing.upgrade.to(plan.name)}
      </Button>
      <UpgradeOutcome upgrade={upgrade} returnPath={returnPath} />
      {/* In the gap under the button: the columns keep their rows at the same height. */}
      {upgrade.ready && !upgrade.changedTo && !upgrade.declined && !upgrade.problem && (
        <p className="absolute inset-x-0 top-full !mt-1 text-center text-ui-xs text-st-fg-2">
          <span className="md:max-xl:hidden">{billing.upgrade.follows(upgrade.creditsAdded, planPriceText(plan, interval))}</span>
          <span className="hidden md:max-xl:inline">{billing.upgrade.follows(null, planPriceText(plan, interval))}</span>
        </p>
      )}
    </div>
  );
}
