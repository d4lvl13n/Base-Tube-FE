import React from 'react';
import { AccountNote, SavedIdea } from '../../../../studio/auth/AccountNote';
import { AuthFrame } from '../../../../studio/auth/AuthFrame';
import { useAuthScreen, usePaidPlan, useSavedIdea } from '../../../../studio/auth/useAuthScreen';
import { WalletSignIn, WalletSignUp } from '../../../../studio/auth/WalletDoor';
import { useWelcomeOffer } from '../../../../hooks/useWelcomeOffer';
import { auth } from '../../../../studio/copy/auth';
import { STUDIO_SIGN_IN_PATH, STUDIO_SIGN_UP_PATH } from '../../../../utils/studioAuth';
import { AIThumbnailsSignIn, AIThumbnailsSignUp } from './AIThumbnailsClerk';

/**
 * The Studio's own sign-in and sign-up pages (`/ai-thumbnails/sign-in/*`, `/ai-thumbnails/sign-up/*`;
 * Clerk's steps are sub-paths). Same Clerk accounts as base.tube. Done, Clerk always goes to
 * `/ai-thumbnails/auth/continue` (AIThumbnailsAuthContinue), which returns to the Studio page the
 * visitor came from (utils/studioAuth) without base.tube's onboarding.
 */

/** Said only while the server offers the credits. */
function NoWelcomeCredits() {
  const { credits } = useWelcomeOffer();
  return credits !== null ? <p className="mt-2 text-center text-ui-xs text-st-fg-3">{auth.walletNoCredits}</p> : null;
}

/** `/ai-thumbnails/sign-in/*`: email (and Google, Discord) with Clerk, or a wallet. */
export function AIThumbnailsSignInPage() {
  const { redirect, location } = useAuthScreen('sign-in');
  const plan = usePaidPlan();
  if (redirect) return redirect;
  return (
    <AuthFrame title={auth.signIn} noteLines={plan ? 1 : 0} note={<AccountNote plan={plan} />} other={{ ...auth.toSignUp, to: STUDIO_SIGN_UP_PATH }}>
      <AIThumbnailsSignIn routing="path" />
      {/* Not beside a later step of Clerk (a code, a password). */}
      {location.pathname.replace(/\/$/, '') === STUDIO_SIGN_IN_PATH && <WalletSignIn asked={Boolean((location.state as { wallet?: boolean } | null)?.wallet)}><NoWelcomeCredits /></WalletSignIn>}
    </AuthFrame>
  );
}

/**
 * `/ai-thumbnails/sign-up/*`: the sign-up, nothing else to fill in (no opt-in box: the shortest
 * way to the Studio). A consent given earlier, in the account window, still goes with it.
 */
export function AIThumbnailsSignUpPage() {
  const { redirect } = useAuthScreen('sign-up');
  const plan = usePaidPlan();
  const idea = useSavedIdea();
  if (redirect) return redirect;
  return (
    <AuthFrame title={auth.createAccount} noteLines={plan ? 1 : 2} note={<AccountNote plan={plan} gift />} other={{ ...auth.toSignIn, to: STUDIO_SIGN_IN_PATH }}>
      {idea && <SavedIdea title={idea} />}
      <AIThumbnailsSignUp routing="path" />
      <WalletSignUp to={STUDIO_SIGN_IN_PATH} />
    </AuthFrame>
  );
}
