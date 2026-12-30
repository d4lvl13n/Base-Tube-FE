import React, { useState } from 'react';
import { Pin, PinOff } from 'lucide-react';
import { reportComment } from '../../../../api/comment';
import type { CommentReply, Comments } from '../../../../hooks/useComments';
import type { Comment } from '../../../../types/comment';
import { watch } from '../../../copy/watch';
import { Badge, MenuItem, toast } from '../../../ui';
import { CommentCard, Replies } from './CommentCard';

const words = watch.comments;

export interface CommentActions {
  /** The person signed in, or null. */
  me: string | null;
  /** The video is theirs: they choose what is pinned. */
  owner: boolean;
  comments: Pick<Comments, 'edit' | 'remove' | 'pin'>;
  /** Sends an answer; rejects with the sentence to show. */
  onReply: (content: string, parentId: number) => Promise<void>;
}

/** A comment and its answers, folded until asked for. */
export function Thread({ comment, replies, ...actions }: { comment: Comment; replies: readonly CommentReply[] } & CommentActions) {
  const [open, setOpen] = useState(false);
  const reply: CommentActions['onReply'] = async (content, parentId) => { await actions.onReply(content, parentId); setOpen(true); };
  return (
    <li>
      <CommentItem comment={comment} pinnable {...actions} onReply={reply} />
      {replies.length > 0 && (
        <Replies show={words.replies(replies.length)} hide={words.hideReplies} open={open} onOpen={setOpen}>
          {replies.map((answer) => <li key={answer.comment.id}><CommentItem comment={answer.comment} to={answer.to} {...actions} onReply={reply} /></li>)}
        </Replies>
      )}
    </li>
  );
}

/** A comment under a public video. */
function CommentItem({ comment, to, pinnable = false, me, owner, comments, onReply }: { comment: Comment; to?: string; pinnable?: boolean } & CommentActions) {
  const { id, commenter, isPinned } = comment;
  const mine = me !== null && (commenter?.id ?? comment.user_id) === me;
  const pin = () => comments.pin.mutateAsync({ id, pinned: !isPinned }).catch(() => { toast.error(words.notPinned); });
  return (
    <CommentCard
      words={words}
      subject="comment"
      name={commenter?.username || words.unnamed}
      picture={commenter?.profile_image_url}
      at={comment.createdAt}
      text={comment.content}
      to={to}
      marks={isPinned && <Badge><Pin aria-hidden="true" />{words.pinned}</Badge>}
      menu={owner && pinnable && <MenuItem icon={isPinned ? <PinOff aria-hidden="true" /> : <Pin aria-hidden="true" />} onSelect={() => void pin()}>{isPinned ? words.unpin : words.pin}</MenuItem>}
      onReply={(content) => onReply(content, id)}
      onSave={mine ? (content) => comments.edit.mutateAsync({ id, content }).then(() => undefined, () => { throw new Error(words.notSaved); }) : undefined}
      onRemove={mine ? () => comments.remove.mutateAsync(id) : undefined}
      // This address of the server says the same thing for a first report and a second one.
      onReport={mine ? undefined : (reason) => reportComment(id, reason).then(() => ({ alreadyReported: false }))}
    />
  );
}
