import React from 'react';
import { useParams } from 'react-router-dom';
import AIThumbnailsLayout from './AIThumbnailsLayout';
import useCTREngine from '../../../hooks/useCTREngine';
import { useStudioAccount } from '../../../hooks/useStudioAccount';
import { useStudioProject } from '../../../hooks/useStudioProject';
import { studioError } from '../../../api/thumbnailStudio';
import { project as text } from '../../../studio/copy/project';
import type { LoadedProject } from '../../../studio/project/useWorkspace';
import { ProjectLoading } from '../../../studio/project/ProjectLoading';
import { ProjectWorkspace } from '../../../studio/project/ProjectWorkspace';
import { SignInGate } from '../../../studio/SignInGate';
import { ButtonLink, EmptyState } from '../../../studio/ui';
import { StudioErrorText } from './components/studio/StudioErrorDetail';

/** One project, for the account it belongs to. */
export default function StudioProjectPage() {
  const { projectId = '' } = useParams();
  const access = useCTREngine();
  const account = useStudioAccount();
  return (
    <AIThumbnailsLayout usageAccess={access.usageAccess} isLoadingQuota={access.isLoadingQuota}>
      <SignInGate access={access} title={text.signIn} waiting={<ProjectLoading />}>
        <Project key={`${account}:${projectId}`} id={projectId} />
      </SignInGate>
    </AIThumbnailsLayout>
  );
}

function Project({ id }: { id: string }) {
  const project = useStudioProject(id);
  if (project.data && project.draft) return <ProjectWorkspace project={project as LoadedProject} />;
  if (project.error) {
    return (
      <EmptyState title={text.unavailable} className="pt-[16vh]" action={<ButtonLink to="/ai-thumbnails/projects">{text.toLibrary}</ButtonLink>}>
        <StudioErrorText error={studioError(project.error)} />
      </EmptyState>
    );
  }
  return <ProjectLoading />;
}
