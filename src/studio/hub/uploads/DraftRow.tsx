import React from 'react';
import { Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { WorkspaceDraft } from '../../../hooks/useDraftWorkspace';
import { hubUploads } from '../../copy/hubUploads';
import { Badge, cn, IconButton, ProgressBar, Thumb } from '../../ui';
import { displayTitle } from './draftStatus';
import type { DraftSummary } from './draftSummary';
import { draftAddress } from './useOpenDraft';
import { useVideoFrame } from './videoFrame';

interface DraftRowProps {
  draft: WorkspaceDraft;
  summary: DraftSummary;
  /** Its chosen thumbnail, when this device has it. */
  imageUrl: string | null;
  current: boolean;
  onOpen: () => void;
  onDelete: () => void;
}

/** One draft of the list: all of it opens the draft. */
export function DraftRow({ draft, summary, imageUrl, current, onOpen, onDelete }: DraftRowProps) {
  const frame = useVideoFrame(imageUrl ? null : draft.entry?.file);
  const image = imageUrl ?? frame;
  const title = displayTitle(draft);
  const address = draftAddress(draft);
  const name = 'block truncate text-left text-ui-sm font-medium text-st-fg after:absolute after:inset-0 after:rounded-lg';
  return (
    <li className={cn('group relative flex items-center gap-3 rounded-lg p-2 transition-colors duration-150 hover:bg-st-fill', current && 'bg-st-fill')}>
      {/* The server's list has no images: without one here, its place stays plain. */}
      {image ? <Thumb src={image} alt="" className="w-20 shrink-0" /> : <span aria-hidden="true" className="aspect-video w-20 shrink-0 rounded-lg bg-st-well" />}
      <div className="min-w-0 flex-1">
        {address
          ? <Link to={address} aria-current={current || undefined} title={title} className={name}>{title}</Link>
          // Not on the server yet: it has no address of its own.
          : <button type="button" onClick={onOpen} aria-current={current || undefined} title={title} className={cn(name, 'w-full')}>{title}</button>}
        <div className="mt-1 flex h-5 items-center text-ui-xs tabular-nums text-st-fg-2">
          {summary.attention ? <Badge tone="warning">{summary.text}</Badge> : <span className="truncate">{summary.text}</span>}
        </div>
        {summary.percent !== null && <ProgressBar value={summary.percent} label={hubUploads.file.uploadOf(title)} className="mt-1" />}
      </div>
      <IconButton
        size="sm"
        label={hubUploads.list.remove(title)}
        onClick={onDelete}
        className="opacity-0 focus-visible:opacity-100 group-hover:opacity-100 coarse:opacity-100"
      >
        <Trash2 aria-hidden="true" />
      </IconButton>
    </li>
  );
}
