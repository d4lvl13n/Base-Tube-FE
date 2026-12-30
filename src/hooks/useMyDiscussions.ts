import { useEffect, useMemo } from 'react';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { passSpaceApi, passSpaceErrorCode } from '../api/passSpace';
import type { MyDiscussions } from '../types/passSpace';

const KEY = ['my-discussions'] as const;

/** The threads of all the passes the person holds, the last written in first. */
export function useMyDiscussions(filter: MyDiscussions['filter'], enabled = true) {
  const query = useInfiniteQuery({
    queryKey: [...KEY, filter],
    queryFn: ({ pageParam }) => passSpaceApi.mine(filter, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: ({ nextCursor }) => nextCursor ?? undefined,
    enabled,
    staleTime: 15_000,
    retry: (failures, error) => failures < 1 && passSpaceErrorCode(error) === null,
  });
  const { data } = query;
  // A thread someone writes in moves up between two pages: it must not show twice.
  const threads = useMemo(() => Array.from(new Map((data?.pages ?? []).flatMap((page) => page.threads).map((thread) => [thread.id, thread])).values()), [data]);
  return { ...query, threads };
}

/** Once the list is on screen, it is read. What is new keeps its mark until the list is asked for again. */
export function useReadDiscussions(readAt: string | undefined) {
  useEffect(() => {
    // Not marked: it only stays new until the next time.
    if (readAt) passSpaceApi.readMine(readAt).catch(() => undefined);
  }, [readAt]);
}

export function useRefreshDiscussions() {
  const client = useQueryClient();
  /** The list, and the discussion of the pass that changed. */
  return (passId: string) => Promise.all([KEY, ['pass-space', passId]].map((queryKey) => client.invalidateQueries({ queryKey })));
}
