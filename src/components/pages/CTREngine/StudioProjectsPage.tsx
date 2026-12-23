import React from 'react';
import useCTREngine from '../../../hooks/useCTREngine';
import { useStudioAccount } from '../../../hooks/useStudioAccount';
import { library } from '../../../studio/copy/library';
import { ProjectWall } from '../../../studio/library/ProjectWall';
import { SignInGate } from '../../../studio/SignInGate';
import { Page } from '../../../studio/ui';

/** Library, first page: the creator's projects. */
export default function StudioProjectsPage() {
  const access = useCTREngine();
  const account = useStudioAccount();
  return (
    <SignInGate access={access} title={library.projects.signIn}>
      <Page><ProjectWall key={account} /></Page>
    </SignInGate>
  );
}
