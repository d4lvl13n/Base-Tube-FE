import React, { useRef } from 'react';
import '@fontsource-variable/geist/index.css';
import { useLocation } from 'react-router-dom';
import { useWelcomeOffer } from '../../hooks/useWelcomeOffer';
import { startStudioAuth } from '../../utils/studioAuth';
import { closeEmailGate, startEmailGateSignIn, type EmailGateFlow, type EmailGateRecord } from '../../utils/studioFunnel';
import { auth } from '../copy/auth';
import { Dialog } from '../ui';
import '../ui/studio.css';
import { AccountStep, ConfirmingStep, GateOffer, GrantedStep, OfferStep, RefusedStep } from './GateSteps';
import { useGateFocus } from './useGateFocus';

const { gate } = auth;

export interface EmailGateProps {
  record: EmailGateRecord | null;
  /** A signed-in visitor never sees the offer or the sign-in screens. */
  signedIn: boolean;
  /** Hidden on sign-in, sign-up and onboarding screens. */
  hidden?: boolean;
  onRetryConfirm: () => void;
}

/**
 * The account window (spec §17.3): shown when a visitor asks for something that needs an account,
 * or when the visitors' free audits are used up for today. It says why, what comes with the
 * account, and has an explicit, never pre-checked marketing consent. Then, without leaving the
 * page: the sign-up or the sign-in in place, and once signed in StudioFunnelBridge confirms the
 * account exactly once and this window shows the result.
 *
 * It has no state of its own that matters: its step lives in sessionStorage (utils/studioFunnel),
 * so it survives Google or Discord redirects and full-page reloads. StudioFunnelBridge mounts it
 * once, above the routes and outside the Studio's frame, hence the font and the styles here.
 */
export function EmailGate({ record: current, signedIn, hidden = false, onRetryConfirm }: EmailGateProps) {
  const location = useLocation();
  const offer = useWelcomeOffer();
  // Closing forgets the record: the window keeps showing its last step while it leaves.
  const last = useRef(current);
  if (current) last.current = current;
  const record = current ?? last.current;
  const open = Boolean(current?.open) && !hidden && !(signedIn && current?.phase === 'form');
  const gift = offer.credits !== null;
  const step = !record ? null
    : record.phase === 'awaiting_sign_in' ? (signedIn ? 'confirming' : record.flow)
      : record.phase;
  const body = useGateFocus(open, step);

  // The anonymous screen saves its brief first, and this page is remembered as the one to come
  // back to (utils/studioAuth), so the continue screen (or the signed-in create screen after a
  // redirect) finds both.
  const choose = (flow: EmailGateFlow) => {
    if (current?.phase !== 'form') return;
    startStudioAuth(flow, location.pathname + location.search, flow === 'sign-up' ? current.marketingConsent : undefined);
    startEmailGateSignIn(flow, current.marketingConsent);
  };

  const title = () => {
    if (record?.phase === 'form') return gate.titles[record.reason];
    if (step === 'sign-up') return gate.signUpTitle;
    if (step === 'sign-in') return gate.signInTitle;
    if (step === 'confirming') return gift ? gate.addingCredits : gate.settingUp;
    if (record?.phase === 'granted' && record.granted) return record.credits ? gate.creditsAdded(record.credits) : gate.welcomeAdded;
    return gate.signedIn;
  };
  const startsOnTitle = step !== 'form' && step !== 'granted';

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => { if (!next) closeEmailGate(); }}
      size="sm"
      title={<span className="outline-none" {...(startsOnTitle ? { tabIndex: -1, 'data-gate-focus': true } : {})}>{title()}</span>}
      description={record?.phase === 'form' ? <GateOffer offer={offer} /> : undefined}
    >
      <div ref={body}>
        {record?.phase === 'form' && <OfferStep record={record} onChoose={choose} />}
        {(step === 'sign-up' || step === 'sign-in') && <AccountStep flow={step} />}
        {step === 'confirming' && <ConfirmingStep />}
        {record?.phase === 'granted' && <GrantedStep record={record} gift={gift} />}
        {record?.phase === 'refused' && <RefusedStep record={record} gift={gift} onRetry={onRetryConfirm} />}
      </div>
    </Dialog>
  );
}
