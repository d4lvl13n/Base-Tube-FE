import { useCallback, useEffect, useRef, useState } from 'react';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addPassLink,
  cancelPassUpdate,
  describePassVideo,
  editPassFile,
  getCreatorDiscussion,
  getPassFiles,
  getPassNote,
  getPassUpdate,
  orderPassFiles,
  orderPassVideos,
  removePassFile,
  saveDiscussionSettings,
  savePassNote,
  type DiscussionFilter,
} from '../api/passSpaceCreator';
import { refreshFiles } from '../lib/uploads/passFileUploads';
import type { AddLinkRequest, CreatorDiscussionPage, CreatorFiles, EditFileRequest, NoteState, PassUpdateState } from '../types/passSpace';
import { plainApiError } from '../utils/plainApiError';
import { queryKeys } from '../utils/queryKeys';
import { onVideosAnswer, passVideosKey } from './useCreatorBusiness';

const keys = queryKeys.passSpaceCreator;
/** A refusal is the same when it is asked again. */
const retry = (failures: number, error: unknown) => {
  const { status } = plainApiError(error);
  return !(status !== null && status >= 400 && status < 500) && failures < 2;
};

// --- videos --------------------------------------------------------------------------------------

/** What the public page of the pass says about its videos is read again. */
export const useOrderPassVideos = (passId: string) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (videoIds: string[]) => orderPassVideos(passId, videoIds),
    onSuccess: (answer) => { onVideosAnswer(client, passId, answer); void client.invalidateQueries({ queryKey: ['pass', passId] }); },
    // The list changed meanwhile: the page shows the new one.
    onError: () => client.invalidateQueries({ queryKey: passVideosKey(passId) }),
  });
};

export const useDescribePassVideo = (passId: string) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ videoId, description }: { videoId: string; description: string | null }) => describePassVideo(passId, videoId, description),
    onSuccess: (answer) => { onVideosAnswer(client, passId, answer); void client.invalidateQueries({ queryKey: ['pass', passId] }); },
  });
};

// --- note ----------------------------------------------------------------------------------------

export const usePassNote = (passId: string) => useQuery({ queryKey: keys.note(passId), queryFn: () => getPassNote(passId), staleTime: 60_000, retry });

export const useSavePassNote = (passId: string) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => savePassNote(passId, body),
    onSuccess: (answer) => { client.setQueryData<NoteState>(keys.note(passId), answer); },
  });
};

// --- the email to the holders --------------------------------------------------------------------

/** The email that waits, read often enough to disappear once it has left. */
export const usePassUpdate = (passId: string, enabled: boolean) =>
  useQuery({
    queryKey: keys.update(passId),
    queryFn: () => getPassUpdate(passId),
    enabled,
    staleTime: 0,
    retry,
    refetchInterval: ({ state }) => {
      const update = state.data?.update;
      if (!update) return false;
      return Date.parse(update.sendAfter) <= Date.now() ? 15_000 : 60_000;
    },
  });

export const useCancelPassUpdate = (passId: string) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (updateId: number) => cancelPassUpdate(passId, updateId),
    onSuccess: (answer) => { client.setQueryData<PassUpdateState>(keys.update(passId), answer); },
    // Too late, or stopped in another tab: the page says where it stands.
    onError: () => client.invalidateQueries({ queryKey: keys.update(passId) }),
  });
};

// --- files ---------------------------------------------------------------------------------------

export const usePassFiles = (passId: string) => useQuery({ queryKey: keys.files(passId), queryFn: () => getPassFiles(passId), staleTime: 15_000, retry });

/** One change of the files, whatever it is: the list is read again after it. */
function useFileChange<Input, Answer>(passId: string, change: (input: Input) => Promise<Answer>, onAnswer?: (answer: Answer) => CreatorFiles) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: change,
    onSuccess: (answer) => { if (onAnswer) client.setQueryData<CreatorFiles>(keys.files(passId), onAnswer(answer)); },
    onSettled: () => refreshFiles(client, passId),
  });
}
const same = (answer: CreatorFiles) => answer;

export const useAddPassLink = (passId: string) => useFileChange(passId, (link: AddLinkRequest) => addPassLink(passId, link));
export const useEditPassFile = (passId: string) =>
  useFileChange(passId, ({ fileId, changes }: { fileId: string; changes: EditFileRequest }) => editPassFile(passId, fileId, changes));
export const useRemovePassFile = (passId: string) => useFileChange(passId, (fileId: string) => removePassFile(passId, fileId), same);
export const useOrderPassFiles = (passId: string) => useFileChange(passId, (fileIds: string[]) => orderPassFiles(passId, fileIds), same);

// --- discussion ----------------------------------------------------------------------------------

export const useCreatorDiscussion = (passId: string, filter: DiscussionFilter, enabled = true) =>
  useInfiniteQuery({
    queryKey: [...keys.discussion(passId), filter],
    queryFn: ({ pageParam }) => getCreatorDiscussion(passId, filter, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page: CreatorDiscussionPage) => page.nextCursor ?? undefined,
    enabled,
    staleTime: 30_000,
    retry,
  });

export const useSaveDiscussionSettings = (passId: string) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (emailsOn: boolean) => saveDiscussionSettings(passId, { emailsOn }),
    onSettled: () => client.invalidateQueries({ queryKey: keys.discussion(passId) }),
  });
};

// --- the order of a list -------------------------------------------------------------------------

/** Several moves in a row make one request. */
const ORDER_WAIT = 600;

/**
 * A list its owner puts in order. A move shows at once; the whole order is sent when the moves stop,
 * and when the page is left. `onRefused`: nothing was saved, the list is back to what the server has.
 */
export function useArrange<T>(items: readonly T[], idOf: (item: T) => string, save: (ids: string[]) => Promise<unknown>, onRefused: (error: unknown) => void) {
  const [order, setOrder] = useState<readonly string[] | null>(null);
  const wanted = useRef<string[] | null>(null);
  const timer = useRef<number>();
  const busy = useRef(false);
  const latest = useRef({ save, onRefused });
  latest.current = { save, onRefused };

  const send = useCallback(async () => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    const next = wanted.current;
    if (!next || busy.current) return;
    busy.current = true;
    try {
      await latest.current.save(next);
    } catch (error) {
      window.clearTimeout(timer.current);
      timer.current = undefined;
      wanted.current = null;
      latest.current.onRefused(error);
    }
    busy.current = false;
    if (wanted.current === null || wanted.current === next) { wanted.current = null; setOrder(null); }
    // Moved again while this order was on its way.
    else if (timer.current === undefined) void send();
  }, []);
  useEffect(() => () => { if (timer.current !== undefined) void send(); }, [send]);

  // What came meanwhile goes last, as on the server.
  const place = (item: T) => { const at = order?.indexOf(idOf(item)) ?? -1; return at < 0 ? items.length : at; };
  const arranged = order ? [...items].sort((a, b) => place(a) - place(b)) : [...items];

  /** One place up (-1) or down (1). */
  const move = (id: string, by: -1 | 1) => {
    const ids = arranged.map(idOf);
    const from = ids.indexOf(id);
    const to = from + by;
    if (from < 0 || to < 0 || to >= ids.length) return;
    [ids[from], ids[to]] = [ids[to], ids[from]];
    wanted.current = ids;
    setOrder(ids);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void send(), ORDER_WAIT);
  };
  return { arranged, move };
}
