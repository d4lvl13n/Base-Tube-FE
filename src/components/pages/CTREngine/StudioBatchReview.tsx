import React from 'react';
import useCTREngine from '../../../hooks/useCTREngine';
import { useStudioAccount } from '../../../hooks/useStudioAccount';
import { BatchView } from '../../../studio/compose/BatchView';
import { batch } from '../../../studio/copy/compose';
import { SignInGate } from '../../../studio/SignInGate';

/** /ai-thumbnails/projects/batch: thumbnails for several videos in one go. */
export default function StudioBatchReview() {
  const account = useStudioAccount();
  const access = useCTREngine();
  return (
    <SignInGate access={access} title={batch.signIn}>
      <BatchView key={account} account={account} />
    </SignInGate>
  );
}
