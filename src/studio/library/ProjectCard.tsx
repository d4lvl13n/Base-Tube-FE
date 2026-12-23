import React from 'react';
import { Ellipsis, Eye, EyeOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import { projectCover } from '../../hooks/useStudioProjects';
import type { StudioProjectSummary } from '../../types/thumbnailStudio';
import { library } from '../copy/library';
import { Badge, cn, IconButton, MakingTile, Menu, MenuItem, Spinner } from '../ui';
import { projectState } from './projectState';
import { WallThumb } from './Wall';

export interface ProjectCardProps {
  project: StudioProjectSummary;
  /** It is being hidden or shown again. */
  changing: boolean;
  onHide: (id: string, hidden: boolean) => void;
}

/** A project is its thumbnail and its name. All of it is the link; hiding it waits in the menu. */
export function ProjectCard({ project, changing, onHide }: ProjectCardProps) {
  const { actions, hide, noImage, show, states } = library.projects;
  const cover = projectCover(project);
  const state = projectState(project);
  // Without a picture yet, the picture's place says what is happening.
  const making = !cover && state?.working ? state : null;
  return (
    <li className={cn('relative transition-opacity duration-150', changing && 'opacity-50')}>
      {cover ? (
        <WallThumb src={cover.asset?.url} alt="" shape={cover.outputFormat ?? 'landscape'} />
      ) : making ? (
        <MakingTile label={making.label} />
      ) : (
        <div className="grid aspect-video place-items-center rounded-lg bg-st-raised text-ui-sm text-st-fg-3">{noImage}</div>
      )}
      <div className="mt-2.5 flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <Link
            to={`/ai-thumbnails/projects/${project.id}`}
            className="line-clamp-2 break-words font-medium text-st-fg after:absolute after:-inset-1.5 after:rounded-xl after:content-[''] focus-visible:!outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-st-focus"
          >
            {project.name}
          </Link>
          <p role="status" className="mt-1.5 flex flex-wrap gap-1.5 empty:hidden">
            {state && !making && <Badge tone={state.tone}>{state.working && <Spinner className="size-3" />}{state.label}</Badge>}
            {project.archived && <Badge>{states.hidden}</Badge>}
          </p>
        </div>
        <Menu
          label={actions(project.name)}
          trigger={
            <IconButton size="sm" tooltip={false} disabled={changing} label={actions(project.name)} className="relative z-10 -mr-1.5 -mt-1.5 text-st-fg-3">
              <Ellipsis aria-hidden="true" />
            </IconButton>
          }
        >
          <MenuItem icon={project.archived ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />} onSelect={() => onHide(project.id, !project.archived)}>
            {project.archived ? show : hide}
          </MenuItem>
        </Menu>
      </div>
    </li>
  );
}
