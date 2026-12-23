import React, { useState } from 'react';
import { EllipsisVertical, Flag, Pencil, Pin, PinOff, Trash2 } from 'lucide-react';
import { reportComment } from '../../../../api/comment';
import type { CommentReply, Comments } from '../../../../hooks/useComments';
import { useSignedInAction } from '../../../../hooks/useSignedInAction';
import type { Comment } from '../../../../types/comment';
import { watch } from '../../../copy/watch';
import { timeAgo } from '../../../time';
import { Avatar, Badge, Button, ConfirmDialog, IconButton, Menu, MenuItem, toast } from '../../../ui';
import { ReportDialog } from '../ReportDialog';
import { Composer } from './Composer';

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

const nameOf = ({ commenter }: Comment) => commenter?.username || words.unnamed;

/** A comment and its answers, folded until asked for. */
export function Thread({ comment, replies, ...actions }: { comment: Comment; replies: readonly CommentReply[] } & CommentActions) {
  const [open, setOpen] = useState(false);
  const reply: CommentActions['onReply'] = async (content, parentId) => { await actions.onReply(content, parentId); setOpen(true); };
  return (
    <li>
      <CommentItem comment={comment} pinnable {...actions} onReply={reply} />
      {replies.length > 0 && (
        <div className="ml-11 mt-1">
          <Button size="sm" variant="ghost" aria-expanded={open} onClick={() => setOpen(!open)} className="-ml-2.5">{open ? words.hideReplies : words.replies(replies.length)}</Button>
          {open && <ul className="mt-3 space-y-5">{replies.map((answer) => <li key={answer.comment.id}><CommentItem comment={answer.comment} to={answer.to} {...actions} onReply={reply} /></li>)}</ul>}
        </div>
      )}
    </li>
  );
}

function CommentItem({ comment, to, pinnable = false, me, owner, comments, onReply }: { comment: Comment; to?: string; pinnable?: boolean } & CommentActions) {
  const [mode, setMode] = useState<'read' | 'edit' | 'reply'>('read');
  const [dialog, setDialog] = useState<'delete' | 'report' | null>(null);
  const whenSignedIn = useSignedInAction();
  const name = nameOf(comment);
  const mine = me !== null && (comment.commenter?.id ?? comment.user_id) === me;
  const read = () => setMode('read');

  const save = (content: string) => comments.edit.mutateAsync({ id: comment.id, content }).then(read, () => { throw new Error(words.notSaved); });
  const pin = () => comments.pin.mutateAsync({ id: comment.id, pinned: !comment.isPinned }).catch(() => { toast.error(words.notPinned); });
  const close = (open: boolean) => { if (!open) setDialog(null); };

  return (
    <article className="flex gap-3">
      <Avatar src={comment.commenter?.profile_image_url} name={name} className="size-8" />
      <div className="min-w-0 flex-1">
        <header className="flex min-h-5 flex-wrap items-center gap-x-2.5 gap-y-0.5 text-ui-sm">
          <span className="min-w-0 truncate font-medium text-st-fg">{name}</span>
          <span className="text-st-fg-3">{timeAgo(comment.createdAt)}</span>
          {comment.isPinned && <Badge><Pin aria-hidden="true" />{words.pinned}</Badge>}
        </header>
        {mode === 'edit' ? <div className="mt-2"><Composer label={words.editOf} action={words.save} initial={comment.content} autoFocus onSend={save} onCancel={read} /></div> : (
          <p className="mt-1 whitespace-pre-wrap break-words text-ui text-st-fg">{to && <span className="text-st-fg-3">@{to} </span>}{comment.content}</p>
        )}
        {mode === 'read' && <Button size="sm" variant="ghost" aria-label={words.replyTo(name)} onClick={() => whenSignedIn(() => setMode('reply'))} className="-ml-2.5 mt-0.5">{words.reply}</Button>}
        {mode === 'reply' && <div className="mt-3"><Composer label={words.replyTo(name)} action={words.reply} autoFocus onSend={(content) => onReply(content, comment.id).then(read)} onCancel={read} /></div>}
      </div>
      <Menu label={words.actions(name)} trigger={<IconButton size="sm" label={words.actions(name)} tooltip={false} className="-mt-1.5"><EllipsisVertical aria-hidden="true" /></IconButton>}>
        {owner && pinnable && <MenuItem icon={comment.isPinned ? <PinOff aria-hidden="true" /> : <Pin aria-hidden="true" />} onSelect={() => void pin()}>{comment.isPinned ? words.unpin : words.pin}</MenuItem>}
        {mine ? (
          <>
            <MenuItem icon={<Pencil aria-hidden="true" />} onSelect={() => setMode('edit')}>{words.editOf}</MenuItem>
            <MenuItem icon={<Trash2 aria-hidden="true" />} tone="danger" onSelect={() => setDialog('delete')}>{words.remove}</MenuItem>
          </>
        ) : <MenuItem icon={<Flag aria-hidden="true" />} onSelect={() => whenSignedIn(() => setDialog('report'))}>{words.report}</MenuItem>}
      </Menu>
      <ConfirmDialog open={dialog === 'delete'} onOpenChange={close} title={words.removeTitle} action={words.removeAction} failed={words.notDeleted} onConfirm={() => comments.remove.mutateAsync(comment.id).then(() => { toast.success(words.deleted); })} />
      {/* This address of the server says the same thing for a first report and a second one. */}
      <ReportDialog open={dialog === 'report'} onOpenChange={close} subject="comment" onSend={(reason) => reportComment(comment.id, reason).then(() => ({ alreadyReported: false }))} />
    </article>
  );
}
