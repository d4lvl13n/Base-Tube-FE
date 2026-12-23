import React from 'react';
import { ManageBillingButton } from '../../components/pages/CTREngine/components/billing/ManageBillingButton';
import { hasLivePlan } from '../../hooks/useSubscription';
import type { MySubscription } from '../../types/subscription';
import { planCredits as text } from '../copy/settings';
import { ButtonLink, Notice, Row, Rows } from '../ui';
import { Block } from './Block';
import { nextPayment, planLine, planNotice, planStatus } from './planText';

/** Stripe comes back to this address: it opens the section that holds the plan now. */
const RETURN_PATH = '/ai-thumbnails/settings/subscription';
const PRICING = '/ai-thumbnails/pricing';

/** The plan: its price, its next payment, what is wrong with it, and where to change it. */
export function PlanBlock({ me }: { me: MySubscription }) {
  const live = hasLivePlan(me);
  // One that ended keeps its invoices; one that never started is no plan.
  const subscription = live || me.subscription?.status === 'canceled' ? me.subscription : null;
  if (!subscription) {
    return (
      <Block title={text.plan}>
        <div className="flex items-center justify-between gap-4 text-ui-sm text-st-fg-2">
          {text.noPlan}
          <ButtonLink to={PRICING}>{text.seePlans}</ButtonLink>
        </div>
      </Block>
    );
  }
  const notice = planNotice(me);
  const status = planStatus(subscription);
  const next = nextPayment(subscription);
  return (
    <Block title={text.plan}>
      {notice && (
        <Notice tone={notice.tone} className="mb-4" action={notice.tone === 'danger' && <ManageBillingButton size="sm" label={text.updateCard} returnPath={RETURN_PATH} />}>
          <p>{notice.message}</p>
        </Notice>
      )}
      <Rows>
        <Row label={live ? text.current : text.last}>{live ? planLine(subscription) : subscription.planName}</Row>
        {status && <Row label={text.status}><span className="text-st-warning-fg">{status}</span></Row>}
        {next && <Row label={text.next}>{next}</Row>}
      </Rows>
      <div className="mt-4 flex flex-wrap items-start gap-2">
        {live
          ? <><ManageBillingButton label={text.manage} returnPath={RETURN_PATH} /><ButtonLink variant="ghost" to={PRICING}>{text.comparePlans}</ButtonLink></>
          : <><ButtonLink to={PRICING}>{text.seePlans}</ButtonLink><ManageBillingButton variant="ghost" label={text.invoices} returnPath={RETURN_PATH} /></>}
      </div>
    </Block>
  );
}
