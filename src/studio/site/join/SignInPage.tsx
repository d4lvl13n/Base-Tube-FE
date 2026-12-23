import React from 'react';
import { SignIn } from '@clerk/clerk-react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import { pluginConsentReturn } from '../../../utils/pluginConsentReturn';
import { clerkLook } from '../../auth/clerkLook';
import { FormSkeleton } from '../../auth/FormSkeleton';
import { WalletSignIn } from '../../auth/WalletDoor';
import { join } from '../../copy/join';
import { HOME } from '../nav';
import { JoinFrame } from './JoinFrame';
import { SIGN_IN, SIGN_UP, USERNAME, useReturnTo, walletAsked, WELCOME } from './returnTo';
import { useReferralLink } from './referral';

/** `/sign-in/*`: an email, Google or Discord with Clerk (its steps are sub-paths), or a wallet. */
export default function SignInPage() {
  const location = useLocation();
  const to = useReturnTo();
  useReferralLink();
  const { isAuthenticated, user } = useAuth();
  // A plugin asked for access: the person goes to its consent page, whatever page they came from.
  const { destination, switchQuery } = pluginConsentReturn(location);
  if (!destination && isAuthenticated && user) return <Navigate to={user.onboarding_status === 'PENDING' ? USERNAME : to ?? HOME} replace />;
  return (
    <JoinFrame to={to} title={join.signIn} other={{ ...join.toSignUp, to: SIGN_UP + switchQuery, state: { from: to } }}>
      <div className="st-auth">
        <SignIn
          routing="path"
          path={SIGN_IN}
          signUpUrl={SIGN_UP + switchQuery}
          forceRedirectUrl={destination}
          signUpForceRedirectUrl={destination}
          fallbackRedirectUrl={to ?? HOME}
          signUpFallbackRedirectUrl={WELCOME}
          fallback={<FormSkeleton withSocialButtons />}
          appearance={clerkLook({ withSwitch: false })}
        />
      </div>
      {/* Not beside a later step (a code, a password), nor for a plugin: its consent needs an email account. */}
      {!destination && location.pathname.replace(/\/$/, '') === SIGN_IN && <WalletSignIn asked={walletAsked(location)} />}
    </JoinFrame>
  );
}
