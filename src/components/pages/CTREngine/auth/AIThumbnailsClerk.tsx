import React from 'react';
import { SignIn } from '@clerk/clerk-react';
import SignUp from '../../../common/VerifiedEmailSignUp';
import { clerkLook } from '../../../../studio/auth/clerkLook';
import { FormSkeleton } from '../../../../studio/auth/FormSkeleton';
import { STUDIO_AUTH_CONTINUE_PATH, STUDIO_SIGN_IN_PATH, STUDIO_SIGN_UP_PATH } from '../../../../utils/studioAuth';
import '../../../../studio/auth/auth.css';

interface AIThumbnailsClerkProps {
  /** `path`: the full page (Clerk's steps are sub-paths of it); `virtual`: in place, in the account window. */
  routing: 'path' | 'virtual';
  withSocialButtons?: boolean;
}

/**
 * Clerk's sign-in for the Studio. Every way out of it (an existing account, a new Google or
 * Discord account, its "Sign up" link) stays in the Studio and ends on the one constant
 * continue address; nothing here depends on the page URL.
 */
export const AIThumbnailsSignIn = React.memo(function AIThumbnailsSignIn({ routing, withSocialButtons = true }: AIThumbnailsClerkProps) {
  const common = {
    signUpUrl: STUDIO_SIGN_UP_PATH,
    fallback: <FormSkeleton withSocialButtons={withSocialButtons} />,
    forceRedirectUrl: STUDIO_AUTH_CONTINUE_PATH,
    signUpForceRedirectUrl: STUDIO_AUTH_CONTINUE_PATH,
    appearance: clerkLook({ withSocialButtons, withSwitch: routing !== 'path' }),
  };
  return (
    <div className={routing === 'path' ? 'st-auth st-auth-page' : 'st-auth'}>
      {routing === 'path' ? <SignIn routing="path" path={STUDIO_SIGN_IN_PATH} {...common} /> : <SignIn routing="virtual" {...common} />}
    </div>
  );
});

/** The sign-up for the Studio: same rules as `AIThumbnailsSignIn`. */
export function AIThumbnailsSignUp({ routing, withSocialButtons = true }: AIThumbnailsClerkProps) {
  const common = {
    signInUrl: STUDIO_SIGN_IN_PATH,
    forceRedirectUrl: STUDIO_AUTH_CONTINUE_PATH,
    signInForceRedirectUrl: STUDIO_AUTH_CONTINUE_PATH,
    appearance: clerkLook({ withSocialButtons, withSwitch: routing !== 'path' }),
  };
  return (
    <div className={routing === 'path' ? 'st-auth st-auth-page' : 'st-auth'}>
      {routing === 'path'
        ? <SignUp social={withSocialButtons} routing="path" path={STUDIO_SIGN_UP_PATH} {...common} />
        : <SignUp social={withSocialButtons} routing="virtual" {...common} />}
    </div>
  );
}
