import React from 'react';
import { ArrowLeft, Wallet } from 'lucide-react';
import { StudioErrorDetail } from '../../components/pages/CTREngine/components/studio/StudioErrorDetail';
import { AIThumbnailsSignIn, AIThumbnailsSignUp } from '../../components/pages/CTREngine/auth/AIThumbnailsClerk';
import { catalogTrial, useSubscriptionPlans } from '../../hooks/useSubscription';
import { deferredWelcomeMessage, freeCreditsText, gateOfferLine, type WelcomeOfferView } from '../../hooks/useWelcomeOffer';
import { STUDIO_SIGN_IN_PATH, STUDIO_SIGN_UP_PATH } from '../../utils/studioAuth';
import { backToEmailGateOffer, closeEmailGate, saveEmailGate, type EmailGateFlow, type EmailGateRecord } from '../../utils/studioFunnel';
import { auth } from '../copy/auth';
import { common } from '../copy/common';
import { Button, ButtonLink, Checkbox, Spinner } from '../ui';
import { emailGateRefusalMessage } from './refusal';

const { gate } = auth;
type Step<Phase extends EmailGateRecord['phase']> = Extract<EmailGateRecord, { phase: Phase }>;

/** What a new account gets: the welcome credits, the free trial, or how creating is paid for. */
export function GateOffer({ offer }: { offer: WelcomeOfferView }) {
  const plans = useSubscriptionPlans(offer.credits === null);
  if (offer.credits === null) return <>{gateOfferLine(offer, catalogTrial(plans.data))}</>;
  if (offer.givenOut) return <>{auth.givenOut}</>;
  return (
    <>
      {gate.giftBefore}<span className="font-medium text-st-fg">{freeCreditsText(offer.credits)}</span>{gate.giftAfter}
      {offer.validDays ? ` ${gate.giftTerms(offer.validDays)}` : ''}
    </>
  );
}

/** The offer: create the account, or sign in. The consent is never checked beforehand. */
export function OfferStep({ record, onChoose }: { record: Step<'form'>; onChoose: (flow: EmailGateFlow) => void }) {
  return (
    <>
      <Checkbox
        checked={record.marketingConsent}
        onChange={(marketingConsent) => saveEmailGate({ ...record, marketingConsent, updatedAt: Date.now() })}
        label={gate.consent}
      />
      <div className="mt-6 space-y-2">
        <Button variant="solid" size="lg" block data-gate-focus onClick={() => onChoose('sign-up')}>{gate.create}</Button>
        <Button variant="ghost" size="lg" block onClick={() => onChoose('sign-in')}>{gate.haveAccount}</Button>
      </div>
    </>
  );
}

/**
 * The account form in place. Clerk handles the email and its code here. Google and Discord
 * continue on the full page: in place ("virtual"), Clerk sends a provider's return to the
 * address set in its dashboard (base.tube's /sign-up in production), while the full pages get
 * it, and Clerk's "continue" step, on their own sub-paths.
 */
export function AccountStep({ flow }: { flow: EmailGateFlow }) {
  const signUp = flow === 'sign-up';
  return (
    <>
      <Button variant="ghost" size="sm" className="-ml-2.5 -mt-2 mb-3" onClick={() => backToEmailGateOffer()}><ArrowLeft aria-hidden="true" />{common.back}</Button>
      {signUp ? <AIThumbnailsSignUp routing="virtual" withSocialButtons={false} /> : <AIThumbnailsSignIn routing="virtual" withSocialButtons={false} />}
      <div className="mt-6 space-y-2 border-t border-st-line pt-5">
        <ButtonLink block to={signUp ? STUDIO_SIGN_UP_PATH : STUDIO_SIGN_IN_PATH}>{gate.social}</ButtonLink>
        {!signUp && <ButtonLink block to={STUDIO_SIGN_IN_PATH} state={{ wallet: true }}><Wallet aria-hidden="true" className="opacity-70" />{auth.wallet}</ButtonLink>}
      </div>
    </>
  );
}

/** Signed in: the credits are being asked for. The title says it. */
export const ConfirmingStep = () => <div className="grid h-24 place-items-center text-st-fg-2"><Spinner className="size-6" /></div>;

const Close = ({ label, ...rest }: { label: string } & React.ComponentProps<typeof Button>) => (
  <Button size="lg" block onClick={() => closeEmailGate()} {...rest}>{label}</Button>
);

/** The account is ready, with its credits or the day they arrive. */
export function GrantedStep({ record, gift }: { record: Step<'granted'>; gift: boolean }) {
  return (
    <>
      <p role="status" className="mb-6 text-ui text-st-fg-2">
        {record.granted
          ? typeof record.balance === 'number' ? gate.balance(record.balance) : gate.inAccount
          : record.deferred ? deferredWelcomeMessage(record.credits, record.grantOn)
            : gift ? gate.readyWithout : gate.ready}
      </p>
      <Close label={gate.goOn} variant="solid" data-gate-focus />
    </>
  );
}

/** Signed in, but the welcome credits were refused. Without the gift there is nothing to claim: the account is ready. */
export function RefusedStep({ record, gift, onRetry }: { record: Step<'refused'>; gift: boolean; onRetry: () => void }) {
  if (!gift) return <><p role="status" className="mb-6 text-ui text-st-fg-2">{gate.ready}</p><Close label={gate.goOn} variant="solid" /></>;
  return (
    <>
      <div role="alert" className="mb-6 text-ui text-st-fg-2">
        {emailGateRefusalMessage(record.code, record.cause, record.message)}
        <StudioErrorDetail error={{ code: record.code, status: record.status }} />
      </div>
      <div className="space-y-2">
        {record.retryable && <Button variant="solid" size="lg" block onClick={onRetry}>{gate.tryAgain}</Button>}
        <Close label={common.close} variant={record.retryable ? 'ghost' : 'secondary'} />
      </div>
      {record.retryable && <p className="mt-3 text-center text-ui-xs text-st-fg-3">{gate.later}</p>}
    </>
  );
}
