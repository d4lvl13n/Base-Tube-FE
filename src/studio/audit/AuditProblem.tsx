import React from 'react';
import { useLocation } from 'react-router-dom';
import { TechnicalErrorDetail } from '../../components/common/TechnicalErrorDetail';
import { catalogTrial, useSubscriptionPlans } from '../../hooks/useSubscription';
import { auditCapacityMessage, useWelcomeOffer } from '../../hooks/useWelcomeOffer';
import type { CTRErrorCode } from '../../types/ctr';
import { startStudioAuth, STUDIO_SIGN_IN_PATH } from '../../utils/studioAuth';
import { openEmailGate } from '../../utils/studioFunnel';
import { audit } from '../copy/audit';
import { Button, ButtonLink, Notice } from '../ui';

export interface AuditProblemProps {
  error: string | null;
  code: CTRErrorCode | null;
  detail?: string | null;
  isAnonymous: boolean;
  /** Today's audits are used up, known before any click. */
  blocked: boolean;
}

/** Why the audit did not start or did not finish, and the way on. Missing credits are told by the button itself. */
export function AuditProblem({ error, code, detail, isAnonymous, blocked }: AuditProblemProps) {
  if (code === 'ANONYMOUS_AUDIT_CAPACITY') return <CapacityNotice />;
  if (error && code !== 'INSUFFICIENT_CREDITS') {
    return (
      <Notice tone="danger" action={code === 'ANONYMOUS_AUDIT_QUOTA_EXCEEDED' && <SignInLink />}>
        <p>{error}<TechnicalErrorDetail detail={detail} /></p>
      </Notice>
    );
  }
  if (blocked) return <Notice title={isAnonymous ? audit.form.noFreeLeft : audit.form.noneLeft} action={isAnonymous && <SignInLink />} />;
  return null;
}

/** The platform's free audits for visitors are used up today: an account goes on. */
function CapacityNotice() {
  const offer = useWelcomeOffer();
  const plans = useSubscriptionPlans(offer.credits === null);
  return (
    <Notice role="alert" action={<Button size="sm" onClick={() => openEmailGate('audit_capacity')}>{audit.form.createAccount}</Button>}>
      <p>{auditCapacityMessage(offer, catalogTrial(plans.data))}</p>
    </Notice>
  );
}

function SignInLink() {
  const location = useLocation();
  return (
    <ButtonLink size="sm" to={STUDIO_SIGN_IN_PATH} onClick={() => startStudioAuth('sign-in', location.pathname + location.search)}>
      {audit.form.signIn}
    </ButtonLink>
  );
}
