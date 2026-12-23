import React, { useState } from 'react';
import { CircleCheck } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { TechnicalErrorDetail } from '../../components/common/TechnicalErrorDetail';
import { startStudioAuth, STUDIO_SIGN_IN_PATH } from '../../utils/studioAuth';
import { creditsReturnDestination } from '../../utils/studioDraft';
import { billing } from '../copy/billing';
import { Button, ButtonLink, Spinner } from '../ui';
import { PRICING_PATH } from './PlanButton';
import { Result } from './Result';
import { usePackConfirmation } from './usePackConfirmation';
import { wayBackLabel } from './wayBack';

const { packSuccess: words, success: shared } = billing;
const CREDITS_PATH = '/ai-thumbnails/settings/credits';

/** Back from Stripe Checkout for a credit pack: what was added, and the way back to what was being done. */
export function PackResult() {
  const [params] = useSearchParams();
  const sessionId = params.get('session_id');
  // The page the checkout was opened on, else the one remembered in this tab.
  const [returnTo] = useState(() => creditsReturnDestination(params.get('return')));
  const { status, added, available, technical, checkAgain } = usePackConfirmation(sessionId);

  const back = (variant: 'solid' | 'secondary' = 'solid') => <ButtonLink size="lg" variant={variant} to={returnTo}>{wayBackLabel(returnTo)}</ButtonLink>;
  const again = <><Button size="lg" variant="solid" onClick={checkAgain}>{shared.checkAgain}</Button>{back('secondary')}</>;
  const reference = sessionId ? shared.reference(sessionId) : undefined;

  switch (status) {
    case 'confirmed':
      return <Result mark={<CircleCheck aria-hidden="true" className="size-7 text-st-success-fg" />} title={words.added(added ?? 0)} lead={available === null ? undefined : words.balance(available)} actions={back()} />;
    case 'slow':
      return <Result title={words.slow} text={words.slowText} footnote={reference} actions={again} />;
    case 'no-session':
      return <Result title={shared.noSession} text={words.noSessionText} actions={<ButtonLink size="lg" variant="solid" to={PRICING_PATH}>{words.seePacks}</ButtonLink>} />;
    case 'signed-out':
      return (
        <Result
          title={words.signedOut}
          text={words.signedOutText}
          actions={<ButtonLink size="lg" variant="solid" to={STUDIO_SIGN_IN_PATH} onClick={() => startStudioAuth('sign-in', CREDITS_PATH)}>{shared.signIn}</ButtonLink>}
        />
      );
    case 'error':
      return <Result title={words.error} text={<>{words.errorText}<TechnicalErrorDetail detail={technical} className="text-st-fg-3" /></>} footnote={reference} actions={again} />;
    default:
      return <Result mark={<Spinner className="size-6 text-st-fg-2" />} title={words.waiting} text={shared.waitingText} actions={back('secondary')} />;
  }
}
