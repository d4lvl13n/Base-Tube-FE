import React from 'react';
import { formatQuotaLimit } from '../../api/ctr';
import { useStudioPricing } from '../../hooks/useStudioCapabilities';
import { useMySubscription } from '../../hooks/useSubscription';
import type { CTRQuotaStatus, CTRUsageAccess } from '../../types/ctr';
import { common } from '../copy/common';
import { planCredits as text } from '../copy/settings';
import { Disclosure, LoadError, Row, Rows, Skeleton } from '../ui';
import { Balance } from './Balance';
import { Block } from './Block';
import { Purchases } from './Purchases';
import { PlanBlock } from './PlanBlock';

/** An account that works with a daily allowance instead of credits. */
function Allowance({ quota }: { quota: CTRQuotaStatus }) {
  return (
    <Block title={text.today}>
      <Rows>
        <Row label={text.creates}>{text.usedOf(quota.generate.used, formatQuotaLimit(quota.generate.limit))}</Row>
        <Row label={text.audits}>{text.usedOf(quota.audit.used, formatQuotaLimit(quota.audit.limit))}</Row>
        <Row label={text.resets}>{new Date(quota.audit.resetsAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</Row>
      </Rows>
    </Block>
  );
}

function Prices({ usageAccess }: { usageAccess: CTRUsageAccess | null }) {
  const pricing = useStudioPricing() ?? usageAccess?.pricing;
  if (!pricing) return null;
  const rows: Array<[string, number]> = [
    [text.actions.create, pricing.ctr.generatePerConcept],
    [text.actions.edit, pricing.thumbnail.editPerImage],
    [text.actions.audit, pricing.ctr.audit],
    [text.actions.auditWithOpinions, pricing.ctr.auditWithPersonas],
    [text.actions.textInImage, pricing.thumbnail.editPerImage],
    [text.actions.textLayer, 0],
    [text.actions.compose, 0],
  ];
  return (
    <div className="border-y border-st-line">
      <Disclosure summary={text.prices}>
        <Rows className="pl-6">{rows.map(([label, cost]) => <Row key={label} label={label}>{cost ? common.credits(cost) : common.free}</Row>)}</Rows>
      </Disclosure>
    </div>
  );
}

/** Plan and credits: the balance first, then the plan, then what was bought and received. */
export function CreditsSection({ usageAccess }: { usageAccess: CTRUsageAccess | null }) {
  const me = useMySubscription();
  const daily = usageAccess?.mode === 'quota';
  return (
    <div className="space-y-10">
      {daily ? <Allowance quota={usageAccess.quota} /> : <Balance credits={usageAccess?.creditInfo ?? null} me={me.data} />}
      {me.data
        ? <PlanBlock me={me.data} />
        : (
          <Block title={text.plan}>
            {me.isError
              ? <LoadError onRetry={() => { void me.refetch(); }} retrying={me.isFetching}>{text.planFailed}</LoadError>
              : <Skeleton className="h-9" />}
          </Block>
        )}
      {!daily && <Purchases />}
      {!daily && <Prices usageAccess={usageAccess} />}
    </div>
  );
}
