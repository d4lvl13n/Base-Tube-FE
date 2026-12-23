import React, { useState } from 'react';
import { useMyReferral, useRotateReferralCode } from '../../../hooks/useProfileData';
import { profile } from '../../copy/profile';
import { PageArea } from '../../shell/AppFrame';
import { Button, ConfirmDialog, CopyField, Figure, Figures, LoadError, Page, PageHeader, Skeleton, toast } from '../../ui';
import { profileError } from '../profileError';
import { FriendCode } from './FriendCode';

const text = profile.invite;

/** The link that brings people to Base.Tube, and what came of it. */
export default function InvitePage() {
  const { data, isPending, isFetching, refetch } = useMyReferral();
  const renew = useRotateReferralCode();
  const [asking, setAsking] = useState(false);
  const { pending = 0, rewarded = 0 } = data?.stats ?? {};
  return (
    <PageArea>
      <Page width="narrow">
        <PageHeader title={text.title} actions={data && <Button onClick={() => setAsking(true)}>{text.renew}</Button>} />
        {data ? <CopyField label={text.link} info={text.linkInfo} value={data.referral_link} />
          : isPending ? <div aria-hidden="true"><Skeleton className="mb-2 h-4 w-20" /><Skeleton className="h-9 rounded-lg coarse:h-11" /></div>
            : <LoadError retrying={isFetching} onRetry={() => void refetch()}>{text.failed}</LoadError>}
        {pending + rewarded > 0 && (
          <section aria-labelledby="invite-results" className="mt-10">
            <h2 id="invite-results" className="mb-3 text-title font-semibold text-st-fg">{text.results}</h2>
            <Figures className="flex gap-12"><Figure label={text.waiting} value={pending} /><Figure label={text.rewarded} value={rewarded} /></Figures>
          </section>
        )}
        <div className="mt-10 border-t border-st-line pt-6"><FriendCode /></div>
        <ConfirmDialog
          open={asking}
          onOpenChange={setAsking}
          title={text.renewTitle}
          description={text.renewBody}
          action={text.renew}
          onConfirm={async () => { await renew.mutateAsync(); toast.success(text.renewed); }}
          failed={(error) => profileError(error, text.renewFailed)}
        />
      </Page>
    </PageArea>
  );
}
