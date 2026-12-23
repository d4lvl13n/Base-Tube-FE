import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Coins, Gauge, TriangleAlert, UserPlus } from 'lucide-react';
import type { CTRUsageAccess, QuotaInfo } from '../../types/ctr';
import { formatQuotaLimit } from '../../api/ctr';
import { useStudioBalanceLoadFailure } from '../../hooks/useStudioBalance';
import { freeCreditsText, useWelcomeOffer, WELCOME_CREDITS_GIVEN_OUT } from '../../hooks/useWelcomeOffer';
import { catalogTrial, entryPlan, trialButtonLabel, useSubscriptionPlans } from '../../hooks/useSubscription';
import { startStudioAuth, STUDIO_SIGN_UP_PATH } from '../../utils/studioAuth';
import { startPlanSignUp } from '../../components/pages/CTREngine/components/billing/billingActions';
import { planPriceText } from '../../components/pages/CTREngine/components/billing/PlanChoices';
import { common } from '../copy/common';
import { shell } from '../copy/shell';
import { ButtonLink, buttonClass, cn, IconButton, ProgressBar, Skeleton, Tooltip } from '../ui';
import { useSession } from './useSession';

const CREDITS_PATH = '/ai-thumbnails/settings/credits';

export interface AllowanceProps {
  usageAccess?: CTRUsageAccess | null;
  isLoading?: boolean;
  /** The menu is icons only. */
  rail?: boolean;
}

/** What the account can still make: credits, a daily allowance, or a visitor's free audits. */
export function Allowance({ usageAccess, isLoading, rail = false }: AllowanceProps) {
  const session = useSession();
  const balance = useStudioBalanceLoadFailure();
  // Only a failed first read is reported; background refresh failures stay silent.
  if (!isLoading && !usageAccess && balance.failed) {
    if (rail) return (
      <IconButton label={`${shell.credits.failed} ${common.retry}`} side="right" loading={balance.retrying} onClick={balance.retry} className="text-st-warning-fg">
        <TriangleAlert aria-hidden="true" />
      </IconButton>
    );
    return (
      <p role="status" className="px-2 text-ui-xs text-st-fg-2">
        {shell.credits.failed}{' '}
        <button type="button" onClick={balance.retry} disabled={balance.retrying} className="font-medium text-st-fg underline underline-offset-2 disabled:opacity-50">
          {common.retry}
        </button>
      </p>
    );
  }
  if (session === 'visitor') return <VisitorAllowance usageAccess={isLoading ? null : usageAccess} rail={rail} />;
  if (session === 'loading' || isLoading) return rail ? <Skeleton className="size-9 rounded-lg" /> : <Skeleton className="h-16 w-full rounded-xl" />;
  if (!usageAccess) return null;
  return usageAccess.mode === 'credits'
    ? <Credits access={usageAccess} rail={rail} />
    : <DailyQuota audit={usageAccess.quota.audit} generate={usageAccess.quota.generate} rail={rail} />;
}

function Credits({ access, rail }: { access: Extract<CTRUsageAccess, { mode: 'credits' }>; rail: boolean }) {
  const { available } = access.creditInfo;
  const shown = available.toLocaleString('en-US');
  if (rail) return (
    <Tooltip label={shell.credits.available(shown)} side="right">
      <Link to={CREDITS_PATH} aria-label={shell.credits.available(shown)} className={buttonClass({ variant: 'ghost', size: 'md' }, 'size-9 px-0')}>
        <Coins aria-hidden="true" />
      </Link>
    </Tooltip>
  );
  return (
    <section aria-label={shell.credits.label} className="rounded-xl bg-st-fill py-2 pl-3 pr-2">
      <div className="flex items-center justify-between gap-2">
        <Link to={CREDITS_PATH} className="group flex min-w-0 items-baseline gap-1.5 rounded">
          <span className="text-title font-semibold tabular-nums text-st-fg">{shown}</span>
          <span className="text-ui-xs text-st-fg-2 group-hover:text-st-fg">{shell.credits.label.toLowerCase()}</span>
        </Link>
        <ButtonLink to={CREDITS_PATH} size="sm" className="h-7 rounded-md px-2 text-ui-xs">{shell.credits.get}</ButtonLink>
      </div>
    </section>
  );
}

const share = (quota: QuotaInfo) => (quota.limit > 0 ? (quota.used / quota.limit) * 100 : 0);
const counted = (quota: QuotaInfo) => `${quota.used}/${formatQuotaLimit(quota.limit)}`;

function DailyQuota({ audit, generate, rail }: { audit: QuotaInfo; generate: QuotaInfo; rail: boolean }) {
  const rows = [
    { label: shell.allowance.creates, quota: generate },
    { label: shell.allowance.audits, quota: audit },
  ];
  if (rail) return (
    <Tooltip side="right" label={rows.map(({ label, quota }) => `${label} ${counted(quota)}`).join(', ')}>
      <span role="img" aria-label={rows.map(({ label, quota }) => `${label} ${counted(quota)}`).join(', ')} className="grid size-9 place-items-center text-st-fg-2">
        <Gauge aria-hidden="true" className="size-4" />
      </span>
    </Tooltip>
  );
  return (
    <section aria-label={shell.allowance.title} className="space-y-2.5 rounded-xl bg-st-fill p-3">
      {rows.map(({ label, quota }) => (
        <div key={label}>
          <div className="mb-1.5 flex justify-between text-ui-xs">
            <span className="text-st-fg-2">{label}</span>
            <span className="tabular-nums text-st-fg-3">{counted(quota)}</span>
          </div>
          <ProgressBar value={share(quota)} label={label} />
        </div>
      ))}
    </section>
  );
}

/**
 * A visitor's allowance: the free audits a day (GET /ctr/quota), and the way in: the
 * free trial (the smallest plan, monthly; sign-up then Stripe Checkout) and a free
 * account. While the welcome gift is on (GET /tool/welcome-offer), the free account
 * with its credits instead. Visitors cannot generate, so no create allowance is shown.
 */
function VisitorAllowance({ usageAccess, rail }: { usageAccess?: CTRUsageAccess | null; rail: boolean }) {
  const location = useLocation();
  const from = location.pathname + location.search;
  const offer = useWelcomeOffer();
  const plans = useSubscriptionPlans();
  const trial = offer.credits === null ? catalogTrial(plans.data) : null;
  const trialPlan = trial ? entryPlan(plans.data) : null;
  const audit = usageAccess?.mode === 'quota' && usageAccess.quota.audit.limit > 0 ? usageAccess.quota.audit : null;
  const gift = offer.credits !== null && !offer.givenOut ? shell.visitor.get(freeCreditsText(offer.credits), offer.validDays) : null;
  const signUp = () => startStudioAuth('sign-up', from);
  const startTrial = () => {
    if (trialPlan) startPlanSignUp({ planId: trialPlan.id, interval: 'month', trial: true }, from);
  };
  const [line, start] = trial && trialPlan ? [trialButtonLabel(trial), startTrial] as const : [shell.visitor.freeAccount, signUp] as const;

  if (rail) return (
    <div className="flex flex-col items-center gap-1">
      {audit && (
        <span className="grid size-9 place-items-center text-st-fg-2" title={shell.allowance.left(Math.max(audit.remaining, 0))}>
          <Gauge aria-hidden="true" className="size-4" />
          <span className="sr-only">{shell.allowance.freeAudits(audit.limit)}</span>
        </span>
      )}
      <Tooltip label={gift ? `${line}. ${gift}` : line} side="right">
        <Link to={STUDIO_SIGN_UP_PATH} onClick={start} aria-label={line} className={buttonClass({ variant: 'secondary' }, 'size-9 px-0')}>
          <UserPlus aria-hidden="true" />
        </Link>
      </Tooltip>
    </div>
  );
  return (
    <section className="space-y-3 rounded-xl bg-st-fill p-3">
      {audit && (
        <div>
          <div className="mb-1.5 flex justify-between gap-2 text-ui-xs">
            <span className="text-st-fg-2">{shell.allowance.freeAudits(audit.limit)}</span>
            <span className="tabular-nums text-st-fg-3">{shell.allowance.left(Math.max(audit.remaining, 0))}</span>
          </div>
          <ProgressBar value={share(audit)} label={shell.allowance.audits} />
        </div>
      )}
      <Link to={STUDIO_SIGN_UP_PATH} onClick={start} className={cn(buttonClass({ variant: 'secondary', size: 'sm', block: true }), 'h-auto min-h-8 whitespace-normal py-1.5 text-center')}>
        {line}
      </Link>
      {trial && trialPlan && (
        <p className="text-ui-xs text-st-fg-3">
          {shell.visitor.trialThen(trial.credits.toLocaleString('en-US'), planPriceText(trialPlan, 'month'))}{' '}
          <Link to={STUDIO_SIGN_UP_PATH} onClick={signUp} className="text-st-fg-2 underline underline-offset-2 hover:text-st-fg">{shell.visitor.orFreeAccount}</Link>
        </p>
      )}
      {gift && <p className="text-ui-xs text-st-fg-3">{gift}</p>}
      {offer.givenOut && <p className="text-ui-xs text-st-fg-3">{WELCOME_CREDITS_GIVEN_OUT}</p>}
    </section>
  );
}
