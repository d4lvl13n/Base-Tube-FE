import React from 'react';
import type { BillingInterval, MySubscription, SubscriptionCatalog, SubscriptionPlan } from '../../types/subscription';
import { formatPlanMoney } from '../../utils/money';
import { billing } from '../copy/billing';
import { ButtonLink, cn, Skeleton } from '../ui';
import { PlanButton } from './PlanButton';
import { PlanColumn } from './PlanColumn';
import { currentPlan, featuredChoice, planExtras, planPriceText, planStep, thumbnailsFrom, trialFor, welcomeStart } from './plans';
import type { Checkout } from './useCheckout';

/** Columns on one surface: the gaps between them are the lines. */
const frame = 'grid gap-px overflow-hidden rounded-2xl bg-st-line';
const columns = (count: number) => (count > 3 ? 'sm:grid-cols-2 xl:grid-cols-4' : 'md:grid-cols-3');

export interface PlanGridProps {
  catalog: SubscriptionCatalog;
  me: MySubscription | null | undefined;
  signedIn: boolean;
  interval: BillingInterval;
  returnPath?: string;
  checkout: Checkout;
}

/** The plans side by side: price, the one button, then what each makes in a month. */
export function PlanGrid({ catalog, me, signedIn, interval, returnPath, checkout }: PlanGridProps) {
  const { conceptCredits } = catalog.videoBreakdown;
  const current = currentPlan(catalog, me);
  const trial = trialFor(catalog, me, signedIn);
  const featured = featuredChoice(catalog, { me, signedIn });
  const free = signedIn ? null : welcomeStart(catalog);
  const { pricing } = billing;

  const billedLine = (plan: SubscriptionPlan) => {
    if (trial) return billing.trial.then(planPriceText(plan, interval));
    const { year } = plan.prices;
    return interval === 'year' ? pricing.billedYearly(formatPlanMoney(year.amountCents, year.currency)) : pricing.billedMonthly;
  };
  const makes = (credits: number, words: (value: number) => string, otherwise: string) => {
    const count = thumbnailsFrom(credits, conceptCredits);
    return count === null ? otherwise : words(count);
  };

  return (
    <div className={cn(frame, columns(catalog.plans.length + (free ? 1 : 0)))}>
      {free && (
        <PlanColumn
          name={pricing.free.name}
          price={formatPlanMoney(0, catalog.plans[0]?.prices.month.currency ?? 'usd')}
          billed={pricing.free.noCard}
          button={<ButtonLink block variant={featured === 'free' ? 'primary' : 'secondary'} to="/ai-thumbnails/sign-up?start=free">{pricing.free.action}</ButtonLink>}
          makes={makes(free.credits, billing.upTo, billing.credits(free.credits))}
          lines={[pricing.free.once(free.credits), pricing.free.within(free.days), pricing.channelStyles(catalog.free.channelProfiles)]}
        />
      )}
      {catalog.plans.map((plan) => {
        const { month, year } = plan.prices;
        const step = planStep(plan, { catalog, me, signedIn, interval });
        return (
          <PlanColumn
            key={plan.id}
            name={plan.name}
            badge={plan.id === current?.id ? pricing.current : undefined}
            price={interval === 'year' ? formatPlanMoney(year.monthlyEquivalentCents, year.currency) : formatPlanMoney(month.amountCents, month.currency)}
            per={pricing.perMonth}
            billed={billedLine(plan)}
            button={(
              <PlanButton
                plan={plan}
                step={step}
                interval={interval}
                trial={trial}
                isCurrent={plan.id === current?.id}
                featured={plan.id === featured}
                returnPath={returnPath}
                checkout={checkout}
              />
            )}
            makes={makes(plan.creditsPerMonth, billing.upToMonthly, billing.creditsMonthly(plan.creditsPerMonth))}
            lines={[billing.creditsMonthly(plan.creditsPerMonth), pricing.channelStyles(plan.channelProfiles), ...planExtras(plan)]}
          />
        );
      })}
    </div>
  );
}

/** The comparison before it is known, at the size it will have. */
export function PlanGridSkeleton() {
  return (
    <div role="status" aria-label={billing.pricing.loading} className={cn(frame, columns(3))}>
      {[0, 1, 2].map((column) => (
        <div key={column} className="flex min-h-[25.75rem] flex-col bg-st-raised p-6">
          <Skeleton className="h-5 w-20" />
          <Skeleton className="mt-5 h-9 w-32" />
          <Skeleton className="mt-3 h-4 w-24" />
          <Skeleton className="mt-7 h-5 w-48" />
          <Skeleton className="mt-[1.125rem] h-9 w-full rounded-lg coarse:h-11" />
          <Skeleton className="mt-8 h-3.5 w-36" />
          <Skeleton className="mt-3.5 h-3.5 w-28" />
        </div>
      ))}
    </div>
  );
}
