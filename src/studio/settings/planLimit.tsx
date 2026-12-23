import React from 'react';
import { billingErrorDetails } from '../../api/subscriptions';
import { hasLivePlan, useSubscriptionPlans } from '../../hooks/useSubscription';
import type { MySubscription, SubscriptionCatalog } from '../../types/subscription';
import { styleLimit as text } from '../copy/settings';
import { ButtonLink, Notice } from '../ui';

/*
 * A plan includes a number of channel styles. Over it a new one is refused (403
 * PROFILE_LIMIT); after a downgrade the ones beyond it stay, read-only (403
 * PROFILE_READ_ONLY). Nothing is ever deleted or hidden.
 */
export interface StyleLimitDetails {
  limit: number | null;
  planId: string | null;
  upgradePlanId: string | null;
}
export type StyleLimitProblem = { kind: 'limit'; details: StyleLimitDetails } | { kind: 'readOnly' };

/** The plan's refusal in a failed request, if it is one. */
export function styleLimitProblem(failure: unknown): StyleLimitProblem | null {
  const { code, details } = billingErrorDetails(failure);
  if (code === 'PROFILE_READ_ONLY') return { kind: 'readOnly' };
  if (code !== 'PROFILE_LIMIT') return null;
  return {
    kind: 'limit',
    details: {
      limit: typeof details?.limit === 'number' ? details.limit : null,
      planId: typeof details?.planId === 'string' ? details.planId : null,
      upgradePlanId: typeof details?.upgradePlanId === 'string' ? details.upgradePlanId : null,
    },
  };
}

/** The account is at its limit already (GET /subscriptions/me): the same refusal, before a form is filled. */
export function styleLimitReached(me: MySubscription | null | undefined, catalog: SubscriptionCatalog | undefined): StyleLimitDetails | null {
  if (!me || me.channelProfiles.used < me.channelProfiles.limit) return null;
  const { limit } = me.channelProfiles;
  const planId = hasLivePlan(me) ? me.subscription!.planId : null;
  const rank = catalog?.plans.find((plan) => plan.id === planId)?.rank ?? 0;
  const upgrade = catalog?.plans.find((plan) => plan.rank > rank && plan.channelProfiles > limit) ?? null;
  return { limit, planId, upgradePlanId: upgrade?.id ?? null };
}

/** "Your plan includes 1 channel style. Pro includes 3." */
export function styleLimitMessage(details: StyleLimitDetails, catalog: SubscriptionCatalog | undefined): string {
  const upgrade = catalog?.plans.find((plan) => plan.id === details.upgradePlanId);
  const now = details.limit === null ? text.reached : text.includes(details.planId ? 'plan' : 'account', details.limit);
  return upgrade ? `${now} ${text.upgrade(upgrade.name, upgrade.channelProfiles)}` : now;
}

export function StyleLimitNotice({ problem, className }: { problem: StyleLimitProblem; className?: string }) {
  const plans = useSubscriptionPlans();
  return (
    <Notice tone="warning" role="alert" className={className} action={<ButtonLink size="sm" to="/ai-thumbnails/pricing">{text.plans}</ButtonLink>}>
      <p>{problem.kind === 'readOnly' ? text.readOnly : styleLimitMessage(problem.details, plans.data)}</p>
    </Notice>
  );
}
