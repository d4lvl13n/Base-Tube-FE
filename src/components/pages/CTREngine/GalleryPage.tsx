import React from 'react';
import useCTREngine from '../../../hooks/useCTREngine';
import { useStudioAccount } from '../../../hooks/useStudioAccount';
import { library } from '../../../studio/copy/library';
import { ImageWall } from '../../../studio/library/ImageWall';
import { SignInGate } from '../../../studio/SignInGate';
import { Page } from '../../../studio/ui';

/** Library, second page: every image the creator made. */
export default function GalleryPage() {
  const access = useCTREngine();
  const account = useStudioAccount();
  return (
    <SignInGate access={access} title={library.images.signIn}>
      <Page><ImageWall key={account} /></Page>
    </SignInGate>
  );
}
