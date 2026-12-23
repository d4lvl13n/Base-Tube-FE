import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '@fontsource-variable/geist/index.css';
import { useAuth } from '../../../../contexts/AuthContext';
import { useStudioAccountState } from '../../../../hooks/useStudioAccount';
import {
  clearStudioAuthOrigin,
  readStudioAuthOrigin,
  STUDIO_AUTH_DEFAULT_DESTINATION,
  STUDIO_NEW_ACCOUNT_WINDOW_MS,
} from '../../../../utils/studioAuth';
import { clearPlanIntent, readPlanIntent } from '../../../../utils/studioDraft';
import { armStudioAuthConfirm } from '../../../../utils/studioFunnel';
import { finishStudioWalletSignIn } from '../../../../utils/studioOnboarding';
import { resumePlanIntent } from '../components/billing/billingActions';
import { auth } from '../../../../studio/copy/auth';
import { Spinner } from '../../../../studio/ui';
import { trackSignUp } from '../../../../utils/analytics';
import '../../../../studio/ui/studio.css';

/** The pricing page's notice when the plan chosen before the sign-up could not open its checkout. */
export type PlanIntentNotice = { planNotice: 'no-trial' } | { planNotice: 'failed'; message: string };

/**
 * `/ai-thumbnails/auth/continue`: the one address every AI Thumbnails sign-in
 * and sign-up ends on (Clerk's force redirects, the wallet sign-in page). It
 * reads this tab's origin marker once (utils/studioAuth; default
 * `/ai-thumbnails/generate`, whose create form restores the brief the visitor
 * wrote before signing up), clears it and goes there, never through
 * base.tube's onboarding:
 *
 *   - a Clerk sign-up (the sign-up page, or a new account made on the sign-in
 *     page) arms the welcome confirmation with the page's opt-in box; the
 *     gate's own sign-up or sign-in keeps its record (StudioFunnelBridge
 *     confirms);
 *   - a PENDING wallet account completes its onboarding quietly first (on
 *     failure it still goes on; the error is logged);
 *   - only an explicitly chosen paid plan opens Stripe Checkout. Old trial
 *     intents go directly to the Studio, just like a free sign-up.
 */
export default function AIThumbnailsAuthContinue() {
  const navigate = useNavigate();
  const { account, resolved, createdAt = null } = useStudioAccountState();
  const { user: walletUser, setUser } = useAuth();
  // Read once: StrictMode and later renders must not see them cleared.
  const [origin] = useState(() => readStudioAuthOrigin());
  const [planIntent] = useState(() => readPlanIntent());
  const [openingCheckout, setOpeningCheckout] = useState(false);
  // One checkout per visit, even when the effect runs again.
  const checkoutStarted = useRef(false);

  useEffect(() => {
    if (!resolved) return undefined;
    clearStudioAuthOrigin();
    clearPlanIntent();
    const destination = origin?.destination ?? STUDIO_AUTH_DEFAULT_DESTINATION;
    const go = () => {
      if (!planIntent || planIntent.trial || account === 'anonymous') {
        navigate(destination, { replace: true });
        return;
      }
      if (checkoutStarted.current) return;
      checkoutStarted.current = true;
      setOpeningCheckout(true);
      const returnPath = planIntent.returnPath ?? (destination.startsWith('/ai-thumbnails/generate?draft=') ? destination : undefined);
      void resumePlanIntent({ ...planIntent, returnPath }).then(outcome => {
        if (outcome.kind === 'checkout') return;
        if (outcome.kind === 'has-plan') navigate(destination, { replace: true });
        else {
          const state: PlanIntentNotice = outcome.kind === 'no-trial' ? { planNotice: 'no-trial' } : { planNotice: 'failed', message: outcome.message };
          navigate(`/ai-thumbnails/pricing${returnPath ? `?return=${encodeURIComponent(returnPath)}` : ''}`, { replace: true, state });
        }
      });
    };
    if (origin && account.startsWith('clerk:')) {
      const newAccount = createdAt !== null && Math.abs(Date.now() - createdAt) <= STUDIO_NEW_ACCOUNT_WINDOW_MS;
      if (origin.intent === 'sign-up' || newAccount)
        armStudioAuthConfirm({ marketingConsent: origin.consent === true, signUpStartedAt: origin.startedAt });
      if (newAccount) trackSignUp(account, 'clerk');
    }
    // A PENDING wallet account is one created by this sign-in.
    if (account.startsWith('web3:') && walletUser?.onboarding_status === 'PENDING') trackSignUp(account, 'wallet');
    if (account.startsWith('web3:') && walletUser) return finishStudioWalletSignIn(walletUser, setUser, go);
    go();
    return undefined;
  }, [resolved, account, createdAt, origin, planIntent, walletUser, setUser, navigate]);

  return (
    <div className="studio grid min-h-dvh place-items-center bg-st-shell">
      <p role="status" className="flex items-center gap-2.5 text-ui text-st-fg-2">
        <Spinner />
        {openingCheckout ? auth.arriving.openingCheckout : auth.arriving.signingIn}
      </p>
    </div>
  );
}
