import React, { useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { passSpaceApi } from '../../../../api/passSpace';
import { usePassThread } from '../../../../hooks/usePassDiscussion';
import type { DiscussionMessage, DiscussionThread } from '../../../../types/passSpace';
import { pass as copy } from '../../../copy/pass';
import { site } from '../../../copy/site';
import { Badge, LoadError, Working } from '../../../ui';
import { common } from '../../../copy/common';
import { CommentCard, Replies } from '../../watch/comments/CommentCard';

const words = copy.discussion;

export interface MessageActions {
  /** Each rejects with the sentence to show. */
  onReply: (body: string, answerTo: number) => Promise<void>;
  onSave: (id: number, body: string) => Promise<void>;
  onRemove: (id: number) => Promise<unknown>;
}

interface Shared {
  passId: string;
  actions: MessageActions;
  /** Missing where the pass has one video. */
  onVideo?: (id: string) => void;
}

/** A message and its answers. What the creator answered is always in view; the others are folded. */
export function MessageThread({ thread, opened = false, at, ...shared }: { thread: DiscussionThread; opened?: boolean; /** The message to bring into view. */ at?: number } & Shared) {
  const [open, setOpen] = useState(opened);
  const { answers, answerCount, video } = thread;
  // The list gives the first answers of a long thread: the rest comes when it is unfolded.
  const whole = usePassThread(shared.passId, open && answers.length < answerCount ? thread.id : null);
  const known = whole.data?.answers ?? answers;
  const first = known.filter(({ author }) => author?.isCreator);
  const others = known.filter(({ author }) => !author?.isCreator);
  const folded = answerCount - first.length;

  const list = useRef<HTMLLIElement>(null);
  useEffect(() => { if (at) list.current?.querySelector(`[data-message="${at}"]`)?.scrollIntoView?.({ block: 'nearest' }); }, [at]);

  const actions = { ...shared.actions, onReply: async (body: string, answerTo: number) => { await shared.actions.onReply(body, answerTo); setOpen(true); } };
  const line = (message: DiscussionMessage) => (
    <li key={message.id} data-message={message.id}><Message message={message} {...shared} actions={actions} onVideo={message.video?.id === video?.id ? undefined : shared.onVideo} /></li>
  );
  return (
    <li ref={list}>
      <Message message={thread} {...shared} actions={actions} />
      {first.length > 0 && <ul className="ml-11 mt-3 space-y-3">{first.map(line)}</ul>}
      {folded > 0 && (
        <Replies show={words.replies(folded)} hide={words.hideReplies} open={open} onOpen={setOpen}>
          {others.map(line)}
          {whole.isLoading && <li><Working>{common.loading}</Working></li>}
          {whole.isError && <li><LoadError onRetry={() => void whole.refetch()}>{words.repliesFailed}</LoadError></li>}
        </Replies>
      )}
    </li>
  );
}

function Message({ message, passId, actions, onVideo }: { message: DiscussionMessage } & Shared) {
  const { id, author, body, video } = message;
  if (message.deleted || !author || body === null) return <p className="text-ui text-st-fg-3">{words.removed}</p>;
  const title = video?.title || site.untitled;
  return (
    <CommentCard
      words={words.card}
      subject="message"
      name={author.name}
      picture={author.pictureUrl}
      at={message.createdAt}
      text={body}
      tinted={author.isCreator}
      who={author.isCreator ? <Badge>{words.creator}</Badge> : author.number !== null && <span className="tabular-nums text-st-fg-2">{words.number(author.number)}</span>}
      marks={message.editedAt && <span className="text-st-fg-3">{words.edited}</span>}
      about={video && onVideo && (
        <button type="button" aria-label={words.under(title)} onClick={() => onVideo(video.id)} className="mt-0.5 flex max-w-full items-center gap-1.5 rounded-sm text-ui-sm text-st-fg-2 transition-colors duration-150 hover:text-st-fg coarse:min-h-8">
          <Play aria-hidden="true" className="size-3 shrink-0 fill-current" /><span className="truncate">{title}</span>
        </button>
      )}
      onReply={(text) => actions.onReply(text, id)}
      onSave={message.canEdit ? (text) => actions.onSave(id, text) : undefined}
      onRemove={message.canDelete ? () => actions.onRemove(id) : undefined}
      onReport={author.isYou ? undefined : (reason) => passSpaceApi.reportMessage(passId, id, reason)}
    />
  );
}
