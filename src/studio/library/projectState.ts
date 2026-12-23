import { isProjectWorking } from '../../hooks/useStudioProjects';
import type { StudioProjectSummary } from '../../types/thumbnailStudio';
import { library } from '../copy/library';
import type { Tone } from '../ui';

export interface ProjectState {
  label: string;
  tone: Tone;
  working?: boolean;
}

const { states } = library.projects;

/** What a creator must notice about a project; nothing when it simply has its thumbnail. */
export function projectState(project: StudioProjectSummary): ProjectState | null {
  if (isProjectWorking(project)) return { label: project.work?.state === 'queued' ? states.waiting : states.creating, tone: 'neutral', working: true };
  if (project.work?.state === 'failed') return { label: states.failed, tone: 'danger' };
  if (project.latestVersion && !project.selectedVersion) return { label: states.choose, tone: 'accent' };
  return null;
}
