import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { passSpaceApi, passSpaceErrorCode } from '../../../api/passSpace';
import { useMyDiscussions, useReadDiscussions, useRefreshDiscussions } from '../../../hooks/useMyDiscussions';
import type { Pass } from '../../../types/pass';
import type { MyDiscussions as Discussions, MyThread } from '../../../types/passSpace';
import { pass as shared } from '../../copy/pass';
import { profile } from '../../copy/profile';
import { More, several } from '../../site/Grid';
import { refusal } from '../../site/pass/discussion/Discussion';
import { MessageThread, type MessageActions } from '../../site/pass/discussion/MessageThread';
import { CommentSkeleton } from '../../site/watch/comments/CommentSection';
import { Badge, Button, EmptyState, LoadError, Segmented } from '../../ui';
import { useUrlState } from '../../useUrlState';

const text = profile.discussions;
const FILTERS = ['yours', 'all'] as const satisfies readonly Discussions['filter'][];

/** What was written in all the passes of the person, answered without opening each one. */
export function MyDiscussions({ passes }: { passes: readonly Pass[] }) {
  const [filter, setFilter] = useUrlState<Discussions['filter']>('messages', 'yours', FILTERS);
  const { threads, data, isError, isFetching, isFetchingNextPage, isFetchNextPageError, hasNextPage, fetchNextPage, refetch } = useMyDiscussions(filter);
  useReadDiscussions(data?.pages[0].readAt);

  return (
    <div className="max-w-3xl">
      <Segmented label={text.filter} value={filter} onChange={setFilter} options={[{ value: 'yours', label: text.yours }, { value: 'all', label: text.all }]} className="mb-6" />
      {!data ? (isError
        ? <LoadError retrying={isFetching} onRetry={() => void refetch()}>{text.failed}</LoadError>
        : <div className="space-y-7">{several(3, () => <CommentSkeleton />)}</div>)
        : threads.length ? (
          <>
            <ul className="space-y-8">{threads.map((thread) => <PassThread key={thread.id} thread={thread} manyVideos={(passes.find(({ id }) => id === thread.pass.id)?.videos.length ?? 0) > 1} />)}</ul>
            <More hasMore={hasNextPage} loading={isFetchingNextPage} failed={isFetchNextPageError} error={text.moreFailed} onMore={() => void fetchNextPage()} />
          </>
        )
        : filter === 'yours' ? <EmptyState title={text.noneYours} action={<Button onClick={() => setFilter('all')}>{text.showAll}</Button>} />
        : <EmptyState title={text.none} />}
    </div>
  );
}

/** One thread, under the name of its pass. */
function PassThread({ thread, manyVideos }: { thread: MyThread; manyVideos: boolean }) {
  const navigate = useNavigate();
  const refresh = useRefreshDiscussions();
  const { id: passId, title } = thread.pass;

  const attempt = async (change: Promise<unknown>, fallback: string) => {
    try {
      await change;
    } catch (error) {
      if (passSpaceErrorCode(error) !== null) void refresh(passId);
      throw new Error(refusal(error, fallback));
    }
    void refresh(passId);
  };
  const actions: MessageActions = {
    onReply: (body, answerTo) => attempt(passSpaceApi.post(passId, { body, answerTo }), shared.discussion.notSent),
    onSave: (id, body) => attempt(passSpaceApi.edit(passId, id, body), shared.discussion.notSaved),
    // Already deleted by someone else: it is what the person wanted.
    onRemove: (id) => passSpaceApi.remove(passId, id).catch((error) => { if (passSpaceErrorCode(error) !== 'MESSAGE_NOT_FOUND') throw error; }).then(() => refresh(passId)),
  };
  return (
    <li>
      <p className="mb-3 flex items-center gap-2 text-ui-sm">
        <Link to={`/watch/${passId}?panel=discussion`} aria-label={text.open(title)} className="min-w-0 truncate rounded-sm font-medium text-st-fg-2 underline-offset-4 hover:text-st-fg hover:underline">{title || profile.passes.untitled}</Link>
        {thread.isNew && <Badge>{text.fresh}</Badge>}
      </p>
      <ul><MessageThread thread={thread} opened={thread.isNew} passId={passId} actions={actions} onVideo={manyVideos ? (videoId) => navigate(`/watch/${passId}?video=${encodeURIComponent(videoId)}`) : undefined} /></ul>
    </li>
  );
}
