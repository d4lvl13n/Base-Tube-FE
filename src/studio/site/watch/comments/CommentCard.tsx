import React, { useState } from 'react';
import { EllipsisVertical, Flag, Pencil, Trash2 } from 'lucide-react';
import { useSignedInAction } from '../../../../hooks/useSignedInAction';
import { timeAgo } from '../../../time';
import { Avatar, Button, cn, ConfirmDialog, IconButton, Menu, MenuItem, toast } from '../../../ui';
import { ReportDialog, type ReportDialogProps } from '../ReportDialog';
import { Composer } from './Composer';

/** The words of one card: a comment under a public video, a message in a pass. */
export interface CardWords {
  reply: string;
  replyTo: (name: string) => string;
  save: string;
  editOf: string;
  actions: (name: string) => string;
  report: string;
  remove: string;
  removeTitle: string;
  removeAction: string;
  notDeleted: string;
  deleted: string;
}

export interface CommentCardProps {
  words: CardWords;
  subject: ReportDialogProps['subject'];
  name: string;
  picture?: string | null;
  at: string;
  text: string;
  /** Who it answers. */
  to?: string;
  /** Right after the name: who this person is here. */
  who?: React.ReactNode;
  /** After the time: what is special about it. */
  marks?: React.ReactNode;
  /** Over the text: what it is about. */
  about?: React.ReactNode;
  /** It stands out from the others. */
  tinted?: boolean;
  /** First in the menu. */
  menu?: React.ReactNode;
  // What the person may do: an action that is missing is not offered. Each rejects with the sentence to show.
  onReply?: (text: string) => Promise<void>;
  onSave?: (text: string) => Promise<void>;
  onRemove?: () => Promise<unknown>;
  onReport?: ReportDialogProps['onSend'];
}

/** What one person wrote, and what another can do with it. */
export function CommentCard({ words, subject, name, picture, at, text, to, who, marks, about, tinted = false, menu, onReply, onSave, onRemove, onReport }: CommentCardProps) {
  const [mode, setMode] = useState<'read' | 'edit' | 'reply'>('read');
  const [dialog, setDialog] = useState<'delete' | 'report' | null>(null);
  const whenSignedIn = useSignedInAction();
  const read = () => setMode('read');
  const close = (open: boolean) => { if (!open) setDialog(null); };

  return (
    <article className={cn('flex gap-3', tinted && '-mx-3 rounded-xl bg-st-fill px-3 py-3')}>
      <Avatar src={picture} name={name} className="size-8" />
      <div className="min-w-0 flex-1">
        <header className="flex min-h-5 flex-wrap items-center gap-x-2.5 gap-y-0.5 text-ui-sm">
          <span className="min-w-0 truncate font-medium text-st-fg">{name}</span>
          {who}
          <span className="text-st-fg-3">{timeAgo(at)}</span>
          {marks}
        </header>
        {about}
        {mode === 'edit' && onSave ? <div className="mt-2"><Composer label={words.editOf} action={words.save} initial={text} autoFocus onSend={(next) => onSave(next).then(read)} onCancel={read} /></div> : (
          <p className="mt-1 whitespace-pre-wrap break-words text-ui text-st-fg">{to && <span className="text-st-fg-3">@{to} </span>}{text}</p>
        )}
        {mode === 'read' && onReply && <Button size="sm" variant="ghost" aria-label={words.replyTo(name)} onClick={() => whenSignedIn(() => setMode('reply'))} className="-ml-2.5 mt-0.5">{words.reply}</Button>}
        {mode === 'reply' && onReply && <div className="mt-3"><Composer label={words.replyTo(name)} action={words.reply} autoFocus onSend={(answer) => onReply(answer).then(read)} onCancel={read} /></div>}
      </div>
      <Menu label={words.actions(name)} trigger={<IconButton size="sm" label={words.actions(name)} tooltip={false} className="-mt-1.5"><EllipsisVertical aria-hidden="true" /></IconButton>}>
        {menu}
        {onSave && <MenuItem icon={<Pencil aria-hidden="true" />} onSelect={() => setMode('edit')}>{words.editOf}</MenuItem>}
        {onRemove && <MenuItem icon={<Trash2 aria-hidden="true" />} tone="danger" onSelect={() => setDialog('delete')}>{words.remove}</MenuItem>}
        {onReport && <MenuItem icon={<Flag aria-hidden="true" />} onSelect={() => whenSignedIn(() => setDialog('report'))}>{words.report}</MenuItem>}
      </Menu>
      {onRemove && <ConfirmDialog open={dialog === 'delete'} onOpenChange={close} title={words.removeTitle} action={words.removeAction} failed={words.notDeleted} onConfirm={() => onRemove().then(() => { toast.success(words.deleted); })} />}
      {onReport && <ReportDialog open={dialog === 'report'} onOpenChange={close} subject={subject} onSend={onReport} />}
    </article>
  );
}

/** The answers under a comment, folded until asked for. */
export function Replies({ show, hide, open, onOpen, children }: { /** The button, folded and unfolded. */ show: string; hide: string; open: boolean; onOpen: (open: boolean) => void; children: React.ReactNode }) {
  return (
    <div className="ml-11 mt-1">
      <Button size="sm" variant="ghost" aria-expanded={open} onClick={() => onOpen(!open)} className="-ml-2.5">{open ? hide : show}</Button>
      {open && <ul className="mt-3 space-y-5">{children}</ul>}
    </div>
  );
}
