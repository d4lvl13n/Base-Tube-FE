import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { common } from '../../copy/common';
import { hubVideos } from '../../copy/hubVideos';
import { toast } from '../../ui';
import type { HubVideo } from './types';
import { explain } from './videoErrors';
import { isPlayable } from './videoFormat';
import { isDraft, watchPage } from './videoLinks';
import { createVideoWrites, inTurn } from './videoWrites';

const { news, errors, several, remove: removal, untitled } = hubVideos;
/** Time enough to read the news and take it back. */
const UNDO_MS = 6_000;

export const titleOf = ({ title }: HubVideo) => title || untitled;

/** What a creator can do to the videos of a channel, with what is said about it. */
export function useVideoActions(channelId: string, watchAgain: (id: number) => void) {
  const client = useQueryClient();
  const writes = useMemo(() => createVideoWrites(client, channelId), [client, channelId]);
  // Good news is for the page it is about. A failure is told wherever the creator is.
  const here = useRef(true);
  useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);
  const latest = useRef(watchAgain);
  latest.current = watchAgain;

  const setPublic = useCallback(async (video: HubVideo, next: boolean): Promise<void> => {
    const { moved, isLast, failure } = await writes.setPublic(video, next);
    writes.settle(moved);
    const id = `visibility-${video.id}`;
    if (failure) {
      if (isLast()) toast.error(explain(errors.visibility(titleOf(video)), failure), { id, action: { label: common.retry, onClick: () => void setPublic(video, next) } });
      return;
    }
    if (!here.current || !isLast()) return;
    const undo = async () => {
      // The creator has chosen again since: there is nothing left to take back.
      if (!isLast()) return;
      const back = await writes.setPublic({ ...video, is_public: next }, video.is_public);
      // It returns to the filter it left, which only a new reading can do.
      writes.settle(true);
      if (back.failure) toast.error(explain(errors.visibility(titleOf(video)), back.failure), { id });
    };
    const canUndo = next || !video.creator_draft_id;
    toast.success((next ? news.public : news.private)(titleOf(video)), { id, duration: UNDO_MS, action: canUndo ? { label: news.undo, onClick: () => void undo() } : undefined });
  }, [writes]);

  /** The ids that could not be changed. */
  const setSeveralPublic = useCallback(async (videos: readonly HubVideo[], next: boolean): Promise<number[]> => {
    // Set aside, and named: these are not failures the creator could retry.
    const notReady = next ? videos.filter(({ status }) => !isPlayable(status)) : [];
    const drafts = next ? videos.filter((video) => isPlayable(video.status) && isDraft(video)) : [];
    const able = videos.filter((video) => !notReady.includes(video) && !drafts.includes(video));
    const failed: number[] = [];
    let moved = false;
    await inTurn(able, async (video) => {
      const flip = await writes.setPublic(video, next);
      moved = moved || flip.moved;
      if (flip.failure) failed.push(video.id);
    });
    writes.settle(moved);
    const done = able.length - failed.length;
    const summary = [
      done > 0 && several.done(done, next),
      failed.length > 0 && several.failed(failed.length),
      notReady.length > 0 && several.notReady(notReady.length),
      drafts.length > 0 && several.drafts(drafts.length),
    ].filter(Boolean).join(' ');
    if (failed.length > 0) toast.error(summary);
    else if (here.current) (done === videos.length ? toast.success : toast.warning)(summary);
    return failed;
  }, [writes]);

  /** Deletes them. Rejects with what to say when some are still there: `left` holds their ids. */
  const remove = useCallback(async (videos: readonly HubVideo[]): Promise<void> => {
    const left = await writes.remove(videos.map(({ id }) => id));
    if (left.length > 0) throw new StillThere(left, videos.length);
    if (here.current) toast.success(news.deleted(videos.length));
  }, [writes]);

  const retry = useCallback(async ({ id }: HubVideo): Promise<void> => {
    try {
      await writes.retry(id);
      latest.current(id);
      if (here.current) toast.success(news.restarted);
    } catch {
      toast.error(errors.retry);
    }
  }, [writes]);

  const copyLink = useCallback(async ({ id, is_public: isPublic }: HubVideo): Promise<void> => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${watchPage(id)}`);
      toast.success(isPublic ? news.linkCopied : news.privateLinkCopied);
    } catch {
      toast.error(news.copyFailed);
    }
  }, []);

  return useMemo(() => ({ setPublic, setSeveralPublic, remove, retry, copyLink, save: writes.save }), [setPublic, setSeveralPublic, remove, retry, copyLink, writes]);
}

export type VideoActions = ReturnType<typeof useVideoActions>;

export class StillThere extends Error {
  constructor(readonly left: readonly number[], total: number) {
    super(total === 1 ? `${errors.remove} ${errors.unknown}` : removal.failedSome(left.length, total));
  }
}
