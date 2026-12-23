import React from 'react';
import { useLocation } from 'react-router-dom';
import { pluginConsentReturn } from '../../../utils/pluginConsentReturn';
import { clerkLook } from '../../auth/clerkLook';
import SignUp from '../../auth/VerifiedEmailSignUp';
import { WalletSignUp } from '../../auth/WalletDoor';
import { join } from '../../copy/join';
import { HOME } from '../nav';
import { JoinFrame } from './JoinFrame';
import { SIGN_IN, SIGN_UP, useReturnTo, WELCOME } from './returnTo';
import { useReferralLink } from './referral';

/** `/sign-up/*`: a new account. It ends on the welcome page, which brings the person back to where they were. */
export default function SignUpPage() {
  const location = useLocation();
  const to = useReturnTo();
  useReferralLink();
  const { destination, switchQuery } = pluginConsentReturn(location);
  const signIn = SIGN_IN + switchQuery;
  return (
    <JoinFrame to={to} title={join.createAccount} other={{ ...join.toSignIn, to: signIn, state: { from: to } }}>
      <div className="st-auth">
        <SignUp
          withSwitch={false}
          routing="path"
          path={SIGN_UP}
          signInUrl={signIn}
          {...(destination
            ? { forceRedirectUrl: destination, signInForceRedirectUrl: destination, consentQuery: switchQuery }
            : { afterSignUpUrl: WELCOME, redirectUrl: WELCOME, signInFallbackRedirectUrl: to ?? HOME })}
          appearance={clerkLook({ withSwitch: false })}
        />
      </div>
      {!destination && location.pathname.replace(/\/$/, '') === SIGN_UP && <WalletSignUp to={SIGN_IN} from={to} />}
    </JoinFrame>
  );
}
