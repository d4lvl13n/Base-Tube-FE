import React, { useEffect, useState } from 'react';
import { CircleCheck } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { TechnicalErrorDetail } from '../../components/common/TechnicalErrorDetail';
import useCTREngine from '../../hooks/useCTREngine';
import { shortDate } from '../../hooks/useSubscription';
import type { MySubscription } from '../../types/subscription';
import { startStudioAuth, STUDIO_SIGN_IN_PATH } from '../../utils/studioAuth';
import { creditsReturnDestination } from '../../utils/studioDraft';
import { billing } from '../copy/billing';
import { Button, ButtonLink, Spinner } from '../ui';
import { PRICING_PATH } from './PlanButton';
import { Result } from './Result';
import { thumbnailsFrom } from './plans';
import { usePlanConfirmation } from './usePlanConfirmation';
import { wayBackLabel } from './wayBack';

const { success: words } = billing;

/** Back from Stripe Checkout for a plan: what was received, and the way back to what was being done. */
export function PaymentResult() {
  const { usageAccess } = useCTREngine();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const sessionId = params.get('session_id');
  const [returnTo] = useState(() => creditsReturnDestination(params.get('return'), '/ai-thumbnails/projects'));
  const returningToBrief = returnTo.startsWith('/ai-thumbnails/generate');
  const { status, me, problem, checkAgain } = usePlanConfirmation(sessionId);
  useEffect(() => {
    if (status === 'confirmed' && returningToBrief) navigate(returnTo, { replace: true });
  }, [status, returningToBrief, returnTo, navigate]);

  const back = (variant: 'solid' | 'secondary' = 'solid') => <ButtonLink size="lg" variant={variant} to={returnTo}>{wayBackLabel(returnTo)}</ButtonLink>;
  const again = <><Button size="lg" variant="solid" onClick={checkAgain}>{words.checkAgain}</Button>{back('secondary')}</>;
  const reference = sessionId ? words.reference(sessionId) : undefined;

  switch (status) {
    case 'confirmed':
      return <Received me={me!} perThumbnail={usageAccess?.mode === 'credits' ? usageAccess.pricing?.ctr.generatePerConcept ?? null : null} action={back()} />;
    case 'slow':
      return <Result title={words.slow} text={words.slowText} footnote={reference} actions={again} />;
    case 'no-session':
      return <Result title={words.noSession} text={words.noSessionText} actions={<ButtonLink size="lg" variant="solid" to={PRICING_PATH}>{words.seePlans}</ButtonLink>} />;
    case 'signed-out':
      return (
        <Result
          title={words.signedOut}
          text={words.signedOutText}
          actions={(
            <ButtonLink size="lg" variant="solid" to={STUDIO_SIGN_IN_PATH} onClick={() => startStudioAuth('sign-in', returningToBrief ? returnTo : '/ai-thumbnails/settings/subscription')}>
              {words.signIn}
            </ButtonLink>
          )}
        />
      );
    case 'error':
      return (
        <Result
          title={words.error}
          text={<>{words.errorText(problem?.message ?? '')}<TechnicalErrorDetail detail={problem?.technical} className="text-st-fg-3" /></>}
          footnote={reference}
          actions={again}
        />
      );
    default:
      return <Result mark={<Spinner className="size-6 text-st-fg-2" />} title={words.waiting} text={words.waitingText} actions={back('secondary')} />;
  }
}

/** The plan is on. A free trial says when it starts to cost. */
function Received({ me, perThumbnail, action }: { me: MySubscription; perThumbnail: number | null; action: React.ReactNode }) {
  const plan = me.subscription!.planName;
  const credits = me.credits.subscription.available;
  const trialing = me.subscription!.status === 'trialing';
  const ends = trialing ? shortDate(me.trialEndsAt || me.subscription!.currentPeriodEnd) : '';
  const makes = thumbnailsFrom(credits, perThumbnail);
  return (
    <Result
      mark={<CircleCheck aria-hidden="true" className="size-7 text-st-success-fg" />}
      title={trialing ? words.trial(plan) : words.onPlan(plan)}
      lead={trialing ? words.trialReceived(credits, makes) : words.received(credits, makes)}
      text={trialing ? (ends ? words.trialUntil(ends) : words.trialNoDate) : undefined}
      actions={action}
    />
  );
}
