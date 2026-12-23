import React from 'react';
import { studioError } from '../../api/thumbnailStudio';
import { useStudioProjects } from '../../hooks/useStudioProjects';
import { useContentReady } from '../../performance/useContentReady';
import { library } from '../copy/library';
import { Button, EmptyState, LoadError } from '../ui';
import { useUrlState } from '../useUrlState';
import { LibraryHeader } from './LibraryHeader';
import { ProjectCard } from './ProjectCard';
import { useHideProject } from './useHideProject';
import { EmptyLibrary, Wall, WallEnd, WallSkeleton } from './Wall';

/** Every project, the latest first. Hidden ones join the list on request (`?hidden=1`). */
export function ProjectWall() {
  const [hidden, setHidden] = useUrlState<'0' | '1'>('hidden', '0', ['0', '1']);
  const showHidden = hidden === '1';
  const { projects, data, error, isPending, isFetching, hasNextPage, isFetchingNextPage, fetchNextPage, refetch } = useStudioProjects({ archived: showHidden });
  const none = Boolean(data) && !projects.length;
  // An empty list may only be a hidden one: ask before calling the library empty.
  const all = useStudioProjects({ archived: true, enabled: Boolean(data) && !showHidden });
  const allHidden = none && all.projects.length > 0;
  const someHidden = showHidden || all.projects.some((project) => project.archived) || Boolean(all.hasNextPage);
  const { setHidden: hide, changing } = useHideProject();
  useContentReady('studio_projects_ready', Boolean(data));

  const failed = error ? studioError(error).message : null;
  const text = library.projects;
  return (
    <>
      <LibraryHeader />
      {failed && !data ? (
        <LoadError retrying={isFetching} onRetry={() => void refetch()}>{failed}</LoadError>
      ) : isPending || (none && !showHidden && all.isPending) ? (
        <WallSkeleton kind="cards" />
      ) : allHidden ? (
        <EmptyState title={text.allHidden} action={<Button onClick={() => setHidden('1')}>{text.showHidden}</Button>} />
      ) : none ? (
        <EmptyLibrary title={text.empty} />
      ) : (
        <>
          <Wall kind="cards" label={text.list}>
            {projects.map((project) => (
              <ProjectCard key={project.id} project={project} changing={changing === project.id} onHide={(id, next) => void hide(id, next)} />
            ))}
          </Wall>
          <WallEnd hasMore={hasNextPage} loading={isFetchingNextPage} failed={failed} onMore={() => void (failed && !hasNextPage ? refetch() : fetchNextPage())}>
            {someHidden && <Button variant="ghost" onClick={() => setHidden(showHidden ? '0' : '1')}>{showHidden ? text.leaveHidden : text.showHidden}</Button>}
          </WallEnd>
        </>
      )}
    </>
  );
}
