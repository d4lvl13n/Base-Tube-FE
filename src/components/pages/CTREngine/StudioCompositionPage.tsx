import React from 'react';
import { useSearchParams } from 'react-router-dom';
import useCTREngine from '../../../hooks/useCTREngine';
import { useStudioAccount } from '../../../hooks/useStudioAccount';
import { CompositionEditor } from '../../../studio/compose/CompositionEditor';
import { compose } from '../../../studio/copy/compose';
import { SignInGate } from '../../../studio/SignInGate';

export { CompositionEditor };

/** /ai-thumbnails/projects/compose: a thumbnail made from the creator's own images. */
export default function StudioCompositionPage() {
  const account = useStudioAccount();
  const access = useCTREngine();
  const [params] = useSearchParams();
  const version = params.get('version') || undefined;
  return (
    <SignInGate access={access} title={compose.signIn}>
      <CompositionEditor key={`${account}-${version}`} account={account} initialVersion={version} />
    </SignInGate>
  );
}
