import { useMemo } from 'react';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { passSpaceApi, passSpaceErrorCode } from '../api/passSpace';
import type { PassSpace, PostMessageRequest } from '../types/passSpace';
import { passSpaceKey } from './usePassSpace';

const discussionKey = (passId: string) => [...passSpaceKey(passId), 'discussion'] as const;
const again = (failures: number, error: unknown) => failures < 1 && passSpaceErrorCode(error) === null;

/** The messages of a pass, newest thread first, and what a person can do with them. The server decides who may. */
export function usePassDiscussion(passId: string) {
  const client = useQueryClient();
  const query = useInfiniteQuery({
    queryKey: [...discussionKey(passId), 'threads'],
    queryFn: ({ pageParam }) => passSpaceApi.threads(passId, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: ({ nextCursor }) => nextCursor ?? undefined,
    staleTime: 15_000,
    retry: again,
  });
  const { data } = query;
  // A message written between two pages must not show twice.
  const threads = useMemo(() => Array.from(new Map((data?.pages ?? []).flatMap((page) => page.threads).map((thread) => [thread.id, thread])).values()), [data]);

  const onSuccess = ({ total }: { total: number }) => {
    client.setQueryData<PassSpace>(passSpaceKey(passId), (space) => space && { ...space, discussion: { total } });
    return client.invalidateQueries({ queryKey: discussionKey(passId) });
  };
  const post = useMutation({ mutationFn: (message: PostMessageRequest) => passSpaceApi.post(passId, message), onSuccess });
  const edit = useMutation({ mutationFn: ({ id, body }: { id: number; body: string }) => passSpaceApi.edit(passId, id, body), onSuccess });
  const remove = useMutation({ mutationFn: (id: number) => passSpaceApi.remove(passId, id), onSuccess });
  /** Someone else removed a message in the meantime. */
  const refresh = () => client.invalidateQueries({ queryKey: discussionKey(passId) });

  return { ...query, threads, post, edit, remove, refresh };
}

export type PassDiscussion = ReturnType<typeof usePassDiscussion>;

/** One whole thread: the one an email leads to, or one with more answers than the list gives. */
export function usePassThread(passId: string, messageId: number | null) {
  return useQuery({
    queryKey: [...discussionKey(passId), 'thread', messageId],
    queryFn: () => passSpaceApi.thread(passId, messageId!),
    enabled: messageId !== null,
    staleTime: 15_000,
    retry: again,
  });
}
