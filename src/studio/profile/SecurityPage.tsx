import React from 'react';
import { UserProfile } from '@clerk/clerk-react';
import { Navigate } from 'react-router-dom';
import { clerkAccountLook } from '../auth/clerkLook';
import { profile } from '../copy/profile';
import { PageArea } from '../shell/AppFrame';
import { Page, PageHeader } from '../ui';
import { DeleteAccount } from './account/DeleteAccount';
import { PROFILE } from './nav';
import { useSignedInByEmail } from './useAccount';

/** The email, the password and the devices of an account opened with an email. A wallet has none of them. */
export default function SecurityPage() {
  const byEmail = useSignedInByEmail();
  if (!byEmail) return <Navigate to={PROFILE} replace />;
  return (
    <PageArea>
      <Page width="narrow">
        <PageHeader title={profile.security.title} />
        <UserProfile routing="hash" appearance={clerkAccountLook()} />
        <DeleteAccount className="mt-10 border-t border-st-line pt-6" />
      </Page>
    </PageArea>
  );
}
