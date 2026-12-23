import React from 'react';
import { RotateCw, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../../../lib/utils';
import { useOptionalUploadSession } from '../../../contexts/UploadQueueContext';
import type { UploadQueueApi, UploadQueueViewEntry } from '../../../hooks/useUploadQueue';
import { hubUploads } from '../../copy/hubUploads';
import { Button } from '../../ui/Button';
import { ProgressBar } from '../../ui/feedback';
import { IconButton } from '../../ui/IconButton';
import { uploadState } from './uploadState';

const words = hubUploads;

/** The page an upload leads to: its draft, its video, or its place among the videos when it failed there. */
function leadsTo(entry: UploadQueueViewEntry, phase: string, draftsOpen: boolean): string | null {
  const draftId = entry.creatorDraft?.draftId;
  if (draftId) return draftsOpen ? `/creator-hub/uploads/${encodeURIComponent(draftId)}` : null;
  if (entry.videoId === null) return null;
  return phase === 'ready' ? `/video/${entry.videoId}` : `/creator-hub/videos?highlight=${entry.videoId}`;
}

interface UploadRowProps {
  entry: UploadQueueViewEntry;
  title: string;
  queue: UploadQueueApi;
  /** The drafts of this account can be opened. */
  draftsOpen?: boolean;
}

/** One upload: its name, where it stands, and the one thing to do about it. */
export function UploadRow({ entry, title, queue, draftsOpen = false }: UploadRowProps) {
  const session = useOptionalUploadSession();
  const id = entry.localId;
  const canceling = !!queue.cancellingIds?.has(id);
  const { phase, label, detail, percent } = uploadState(entry, canceling);
  const to = leadsTo(entry, phase, draftsOpen);
  // Once its video exists, a failed upload is retried among the videos, not sent again.
  const canSendAgain = phase === 'failed' && entry.videoId === null;

  return (
    <li className={cn('relative px-4 py-2.5', to && 'transition-colors duration-150 hover:bg-st-fill')}>
      <div className="flex min-h-9 items-center gap-2">
        <div className="min-w-0 flex-1">
          {to
            // The link covers the row; the buttons stand above it.
            ? <Link to={to} className="block truncate text-ui-sm font-medium text-st-fg after:absolute after:inset-0">{title}</Link>
            : <p className="truncate text-ui-sm font-medium text-st-fg">{title}</p>}
          <p className={cn('truncate text-ui-xs tabular-nums', phase === 'failed' && entry.status !== 'aborted' ? 'text-st-danger-fg' : 'text-st-fg-2')}>{label}</p>
        </div>
        {!canceling && (
          <div className="relative flex shrink-0 items-center gap-1">
            {entry.status === 'auth_required' && session && <Button size="sm" onClick={() => void session.requestSignIn()}>{words.notices.signInAction}</Button>}
            {entry.status === 'retry_wait' && <IconButton size="sm" label={words.file.retryNow} onClick={() => void queue.retryEntry(id)}><RotateCw aria-hidden="true" /></IconButton>}
            {canSendAgain && <IconButton size="sm" label={words.earlier.again(title)} onClick={() => void queue.replaceAttempt(id)}><RotateCw aria-hidden="true" /></IconButton>}
            {phase === 'uploading' && entry.status !== 'auth_required' && <IconButton size="sm" label={words.file.cancelThis(title)} onClick={() => void queue.abortEntry(id)}><X aria-hidden="true" /></IconButton>}
            {(phase === 'ready' || phase === 'failed') && <IconButton size="sm" label={words.earlier.dismiss(title)} onClick={() => void queue.removeEntry(id)}><X aria-hidden="true" /></IconButton>}
          </div>
        )}
      </div>
      {detail && <p className="mt-0.5 text-ui-xs text-st-fg-2">{detail}</p>}
      {percent !== null && <ProgressBar value={percent} label={words.file.uploadOf(title)} className="mt-1.5" />}
    </li>
  );
}
