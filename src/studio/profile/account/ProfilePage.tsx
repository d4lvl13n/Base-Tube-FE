import React from 'react';
import { useUser } from '@clerk/clerk-react';
import { useMyProfile } from '../../../hooks/useProfileData';
import { profile as copy } from '../../copy/profile';
import { PageArea } from '../../shell/AppFrame';
import { LinkRow, LoadError, Page, PageHeader, Skeleton } from '../../ui';
import { SECURITY } from '../nav';
import { useSignedInByEmail } from '../useAccount';
import { WalletSection } from '../wallet/WalletSection';
import { realEmail } from './accountForm';
import { ProfileForm } from './ProfileForm';

const text = copy.account;

function FormSkeleton({ fields }: { fields: number }) {
  return (
    <div aria-hidden="true" className="space-y-5">
      <div className="flex items-center gap-5"><Skeleton className="size-20 rounded-full" /><Skeleton className="h-8 w-28 rounded-lg" /></div>
      {Array.from({ length: fields }, (_, field) => <div key={field}><Skeleton className="mb-2 h-4 w-20" /><Skeleton className="h-9 rounded-lg coarse:h-11" /></div>)}
      <div className="flex justify-end"><Skeleton className="h-9 w-28 rounded-lg coarse:h-11" /></div>
    </div>
  );
}

/** Who the person is on Base.Tube, how they sign in, and their wallet. */
export default function ProfilePage() {
  const byEmail = useSignedInByEmail();
  const { user } = useUser();
  const { data, isPending, isFetching, refetch } = useMyProfile();
  return (
    <PageArea>
      <Page width="narrow">
        <PageHeader title={text.title} />
        {data ? <ProfileForm profile={data} byEmail={byEmail} />
          : isPending ? <FormSkeleton fields={byEmail ? 1 : 3} />
            : <LoadError retrying={isFetching} onRetry={() => void refetch()}>{text.failed}</LoadError>}
        {byEmail && (
          <div className="mt-10 border-t border-st-line pt-3">
            <LinkRow to={SECURITY} className="-mx-3 w-[calc(100%+1.5rem)]" title={copy.nav.security} detail={<span className="truncate">{user?.primaryEmailAddress?.emailAddress || realEmail(data?.email)}</span>} />
          </div>
        )}
        <WalletSection className={byEmail ? 'mt-3 border-t border-st-line pt-6' : 'mt-10 border-t border-st-line pt-6'} />
      </Page>
    </PageArea>
  );
}
