import { useInfiniteQuery } from '@tanstack/react-query';
import { thumbnailStudioApi } from '../api/thumbnailStudio';
import { useStudioAccount } from './useStudioAccount';
import type { StudioProjectSummary } from '../types/thumbnailStudio';

/**
 * The account's projects, newest change first. One cached list shared by the
 * library, the menu and the search; it reads again while a project is generating.
 */
export function useStudioProjects({ archived = false, enabled = true }: { archived?: boolean; enabled?: boolean } = {}) {
  const account = useStudioAccount();
  const query = useInfiniteQuery({
    queryKey: ['thumbnail-studio', account, 'projects', archived],
    queryFn: ({ pageParam }) => thumbnailStudioApi.projects({ archived, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor || undefined,
    retry: false,
    enabled: enabled && account !== 'anonymous',
    refetchInterval: ({ state }) => (state.data?.pages.some((page) => page.items.some(isProjectWorking)) ? 5000 : false),
  });
  return { ...query, projects: query.data?.pages.flatMap((page) => page.items) ?? [] };
}

export const isProjectWorking = (project: StudioProjectSummary) => (project.work?.activeCount || 0) > 0;

/** The image that stands for a project: the one kept, else the latest. */
export const projectCover = (project: StudioProjectSummary) => project.selectedVersion || project.latestVersion || null;
