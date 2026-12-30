import React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { passSpaceApi, passSpaceErrorCode, passSpaceErrorText } from '../../../api/passSpace';
import { useCreatorDiscussion, useSaveDiscussionSettings } from '../../../hooks/usePassSpaceCreator';
import { passSpaceKey } from '../../../hooks/usePassSpace';
import type { DiscussionFilter } from '../../../api/passSpaceCreator';
import { queryKeys } from '../../../utils/queryKeys';
import { hubPassSpace } from '../../copy/hubPassSpace';
import { pass as shared } from '../../copy/pass';
import { More, several } from '../../site/Grid';
import { MessageThread, type MessageActions } from '../../site/pass/discussion/MessageThread';
import { CommentSkeleton } from '../../site/watch/comments/CommentSection';
import { Button, EmptyState, LoadError, Segmented, Switch, toast } from '../../ui';
import { useUrlState } from '../../useUrlState';
import { hubError } from '../hubError';

const words = hubPassSpace.discussion;
const FILTERS = ['all', 'unanswered'] as const satisfies readonly DiscussionFilter[];

const refusal = (error: unknown, fallback: string): string => {
  switch (passSpaceErrorCode(error)) {
    case 'ACCOUNT_MUTED': return shared.discussion.muted;
    case 'MESSAGE_NOT_FOUND': return shared.discussion.gone;
    case 'RATE_LIMITED':
    case 'INVALID_MESSAGE': return passSpaceErrorText(error) ?? fallback;
    default: return hubError(error, fallback);
  }
};

/** What the holders ask, and the answers of the creator. */
export function PassDiscussion({ passId, manyVideos }: { passId: string; manyVideos: boolean }) {
  const client = useQueryClient();
  const [filter, setFilter] = useUrlState<DiscussionFilter>('messages', 'all', FILTERS);
  const list = useCreatorDiscussion(passId, filter);
  const emails = useSaveDiscussionSettings(passId);
  const pages = list.data?.pages;
  const latest = pages?.[0];
  // A message written between two pages must not show twice.
  const threads = Array.from(new Map((pages ?? []).flatMap((page) => page.threads).map((thread) => [thread.id, thread])).values());

  const refresh = () => Promise.all([queryKeys.passSpaceCreator.discussion(passId), passSpaceKey(passId)].map((queryKey) => client.invalidateQueries({ queryKey })));
  const attempt = async (change: Promise<unknown>, fallback: string) => {
    try {
      await change;
    } catch (error) {
      if (passSpaceErrorCode(error) === 'MESSAGE_NOT_FOUND') void refresh();
      throw new Error(refusal(error, fallback));
    }
    void refresh();
  };
  const actions: MessageActions = {
    onReply: (body, answerTo) => attempt(passSpaceApi.post(passId, { body, answerTo }), shared.discussion.notSent),
    onSave: (id, body) => attempt(passSpaceApi.edit(passId, id, body), shared.discussion.notSaved),
    // Already deleted by its author: it is what the creator wanted.
    onRemove: (id) => passSpaceApi.remove(passId, id).catch((error) => { if (passSpaceErrorCode(error) !== 'MESSAGE_NOT_FOUND') throw error; }).then(refresh),
  };
  const watch = (videoId: string) => window.open(`/watch/${passId}?video=${encodeURIComponent(videoId)}`, '_blank', 'noopener');

  const waiting = latest?.unanswered;
  const emailsOn = emails.isPending ? emails.variables : latest?.settings.emailsOn;
  return (
    <div className="max-w-3xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <Segmented
          label={words.filter}
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: words.all },
            { value: 'unanswered', label: <>{words.unanswered}{waiting ? <span className="ml-1.5 tabular-nums text-st-fg-3">{waiting}</span> : null}</> },
          ]}
        />
        {emailsOn !== undefined && <Switch label={words.emails} info={words.emailsInfo} checked={emailsOn} disabled={emails.isPending} onChange={(on) => emails.mutate(on, { onError: (error) => { toast.error(hubError(error, words.emailsFailed)); } })} />}
      </div>
      {!pages ? (list.isError
        ? <LoadError retrying={list.isFetching} onRetry={() => void list.refetch()}>{words.failed}</LoadError>
        : <div className="space-y-7">{several(3, () => <CommentSkeleton />)}</div>)
        : threads.length ? (
          <>
            <ul className="space-y-6">{threads.map((thread) => <MessageThread key={thread.id} thread={thread} passId={passId} actions={actions} onVideo={manyVideos ? watch : undefined} />)}</ul>
            <More hasMore={list.hasNextPage} loading={list.isFetchingNextPage} failed={list.isFetchNextPageError} error={words.moreFailed} onMore={() => void list.fetchNextPage()} />
          </>
        )
        : filter === 'unanswered' ? <EmptyState title={words.allAnswered} action={<Button onClick={() => setFilter('all')}>{words.showAll}</Button>} />
        : <p role="status" className="py-10 text-center text-ui text-st-fg-2">{words.empty}</p>}
    </div>
  );
}
