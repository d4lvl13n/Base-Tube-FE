import React, { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { lostThePass, passSpaceErrorCode, passSpaceErrorText } from '../../../../api/passSpace';
import { usePassDiscussion, usePassThread } from '../../../../hooks/usePassDiscussion';
import { pass as copy } from '../../../copy/pass';
import { Button, LoadError, Notice } from '../../../ui';
import { More, several } from '../../Grid';
import { CommentSkeleton, Mine } from '../../watch/comments/CommentSection';
import { MessageThread, type MessageActions } from './MessageThread';

const words = copy.discussion;

/** Why a message was refused, in the words of the page. How long to wait is the server's to say. */
export function refusal(error: unknown, fallback: string): string {
  if (lostThePass(error)) return words.lost;
  switch (passSpaceErrorCode(error)) {
    case 'ACCOUNT_MUTED': return words.muted;
    case 'MESSAGE_NOT_FOUND': return words.gone;
    case 'RATE_LIMITED':
    case 'INVALID_MESSAGE': return passSpaceErrorText(error) ?? fallback;
    default: return fallback;
  }
}

export interface DiscussionProps {
  passId: string;
  /** The video on the stage: a new message is written under it. */
  videoId: string;
  /** With one video, a message does not say which. */
  several: boolean;
  onVideo: (id: string) => void;
  /** The thread of this message alone: an email leads here. */
  message: number | null;
  onAll: () => void;
  /** The server says the person no longer has the pass. */
  onLost: () => void;
}

/** What the holders of a pass and its creator write to each other. */
export function Discussion({ passId, videoId, several: manyVideos, onVideo, message, onAll, onLost }: DiscussionProps) {
  const discussion = usePassDiscussion(passId);
  const one = usePassThread(passId, message);
  const { threads, data, error, isPending, isFetching, isFetchingNextPage, isFetchNextPageError, hasNextPage, fetchNextPage, refetch, post, edit, remove, refresh } = discussion;
  const lost = lostThePass(error) || lostThePass(one.error) || [post, edit, remove].some((change) => lostThePass(change.error));
  useEffect(() => { if (lost) onLost(); }, [lost, onLost]);
  if (lost) return <Notice role="alert">{words.lost}</Notice>;

  const attempt = async (change: Promise<unknown>, fallback: string) => {
    try {
      await change;
    } catch (failure) {
      if (passSpaceErrorCode(failure) === 'MESSAGE_NOT_FOUND') void refresh();
      throw new Error(refusal(failure, fallback));
    }
  };
  const actions: MessageActions = {
    onReply: (body, answerTo) => attempt(post.mutateAsync({ body, answerTo, videoId }), words.notSent),
    onSave: (id, body) => attempt(edit.mutateAsync({ id, body }), words.notSaved),
    // Already deleted by someone else: it is what the person wanted.
    onRemove: (id) => remove.mutateAsync(id).catch((failure) => { if (passSpaceErrorCode(failure) !== 'MESSAGE_NOT_FOUND') throw failure; return refresh(); }),
  };
  const shared = { passId, actions, onVideo: manyVideos ? onVideo : undefined };
  const waiting = <div className="mt-8 space-y-7">{several(3, () => <CommentSkeleton />)}</div>;

  if (message !== null) {
    const gone = passSpaceErrorCode(one.error) === 'MESSAGE_NOT_FOUND';
    return (
      <>
        <Button size="sm" variant="ghost" onClick={onAll} className="-ml-2.5"><ArrowLeft aria-hidden="true" />{words.all}</Button>
        {gone ? <Notice className="mt-4">{words.gone}</Notice>
          : one.data ? <ul className="mt-4"><MessageThread key={one.data.id} thread={one.data} opened at={message} {...shared} /></ul>
            : one.isPending ? waiting
              : <LoadError className="mt-4" retrying={one.isFetching} onRetry={() => void one.refetch()}>{words.failed}</LoadError>}
      </>
    );
  }
  return (
    <>
      <Mine label={words.add} action={words.send} onSend={(body) => attempt(post.mutateAsync({ body, videoId }), words.notSent)} />
      {isPending ? waiting
        : !data ? <LoadError className="mt-6" retrying={isFetching} onRetry={() => void refetch()}>{words.failed}</LoadError>
          : (
            <>
              {threads.length > 0 && <ul className="mt-6 space-y-6">{threads.map((thread) => <MessageThread key={thread.id} thread={thread} {...shared} />)}</ul>}
              <More hasMore={hasNextPage} loading={isFetchingNextPage} failed={isFetchNextPageError} error={words.moreFailed} onMore={() => void fetchNextPage()} />
            </>
          )}
    </>
  );
}
