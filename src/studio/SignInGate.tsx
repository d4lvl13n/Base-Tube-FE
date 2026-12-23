import React from 'react';
import AIThumbnailsSignInOptions from '../components/pages/CTREngine/components/AIThumbnailsSignInOptions';
import { common } from './copy/common';
import { shell } from './copy/shell';
import { usePageTitle } from './usePageTitle';

export interface SignInGateProps {
  access: { isAuthenticated: boolean; isAnonymous: boolean };
  /** Why an account is needed here: "Sign in to see your projects". */
  title: string;
  /** The page's own placeholder, while the account is being read. */
  waiting?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * A private page. It waits for the account (email or wallet) before deciding, so a
 * signed-in creator never sees a sign-in prompt flash; a visitor gets the two ways in.
 */
export function SignInGate({ access, title, waiting, children }: SignInGateProps) {
  usePageTitle(!access.isAuthenticated && access.isAnonymous ? shell.signIn : undefined);
  if (access.isAuthenticated) return <>{children}</>;
  if (!access.isAnonymous) return <>{waiting ?? <p role="status" className="sr-only">{common.loadingAccount}</p>}</>;
  return (
    <section className="mx-auto flex w-full max-w-xs flex-col items-center pt-[16vh] text-center">
      <h1 className="text-heading font-semibold text-st-fg">{title}</h1>
      <div className="mt-6 w-full rounded-xl bg-st-raised p-1.5"><AIThumbnailsSignInOptions /></div>
    </section>
  );
}
