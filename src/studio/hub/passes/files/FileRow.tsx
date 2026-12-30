import React from 'react';
import { ArrowDown, ArrowUp, FileText, Link2, MoreHorizontal, Pencil, Replace, Trash2, X } from 'lucide-react';
import type { PassUpload } from '../../../../lib/uploads/passFileUploads';
import { SPACE_LIMITS, type CreatorFile } from '../../../../types/passSpace';
import { hubPassSpace } from '../../../copy/hubPassSpace';
import { fileSize } from '../../../fileSize';
import { Button, IconButton, Menu, MenuItem, MenuSeparator, ProgressBar } from '../../../ui';
import { hubError } from '../../hubError';
import { AddDescription, InPlaceForm, useInPlace } from '../InPlace';

const words = hubPassSpace.files;
const { upload: sending } = words;
const about = hubPassSpace.description;

/** How far an upload is, and what can be done about it. */
function UploadState({ upload, onRetry }: { upload: PassUpload; onRetry: () => void }) {
  const { state, percent, name, error, canRetry, replaces } = upload;
  if (state === 'failed') {
    return (
      <div role="alert" className="mt-1 text-ui-sm">
        <p className="text-st-danger-fg">{hubError(error, sending.failed)}</p>
        {canRetry && <Button size="sm" className="mt-2" onClick={onRetry}>{sending.again}</Button>}
      </div>
    );
  }
  return (
    <div className="mt-0.5 text-ui-sm tabular-nums text-st-fg-2">
      {replaces && <p className="truncate">{sending.replacing(name)}</p>}
      <p>{state === 'waiting' ? sending.waiting : state === 'checking' ? sending.checking : sending.sending(percent)}</p>
      <ProgressBar className="mt-2 max-w-sm" value={percent} label={sending.of(name)} />
    </div>
  );
}

const StopButton = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <IconButton size="sm" label={label} onClick={onClick}><X aria-hidden="true" /></IconButton>
);

const Line = ({ link = false, children, end }: { link?: boolean; children: React.ReactNode; end?: React.ReactNode }) => {
  const Icon = link ? Link2 : FileText;
  return (
    <li className="flex min-h-14 items-start gap-3 py-2">
      <Icon aria-hidden="true" className="mt-2 size-[1.125rem] shrink-0 text-st-fg-2" />
      <div className="min-w-0 flex-1 py-1">{children}</div>
      {end}
    </li>
  );
};

const nameClass = 'truncate text-ui font-medium text-st-fg';

/** A file the server does not have a line for yet. */
export const NewFileRow = ({ upload, onRetry, onCancel }: { upload: PassUpload; onRetry: () => void; onCancel: () => void }) => (
  <Line end={<StopButton label={sending.cancel(upload.name)} onClick={onCancel} />}>
    <p className={nameClass}>{upload.name}</p>
    <UploadState upload={upload} onRetry={onRetry} />
  </Line>
);

export interface FileRowProps {
  file: CreatorFile;
  /** Its upload, or the one of the file that takes its place, when this tab sends it. */
  upload?: PassUpload;
  /** The title of the video it goes with. */
  video?: string;
  first: boolean;
  last: boolean;
  onEdit: () => void;
  /** Null removes the description. */
  onDescribe: (description: string | null) => Promise<unknown>;
  onReplace: () => void;
  onRemove: () => void;
  onMove: (by: -1 | 1) => void;
  onRetry: () => void;
  onCancel: () => void;
  /** Takes away what another tab left unfinished, or a failed line. */
  onClear: () => void;
}

/** One file or link of the pass. */
export function FileRow({ file, upload, video, first, last, onEdit, onDescribe, onReplace, onRemove, onMove, onRetry, onCancel, onClear }: FileRowProps) {
  const { name, description, status, sizeBytes, downloads, replacement, canRemove } = file;
  const { editing, opener, open, close } = useInPlace();
  const link = file.kind === 'link';
  const ready = status === 'ready';
  const unfinished = !upload && (!ready || replacement !== null);
  // A file on its way brings its own name: a change made now would be lost.
  const settled = ready && !upload && !replacement;
  const facts = [
    sizeBytes !== null && fileSize(sizeBytes),
    ready && downloads > 0 && (link ? words.opens(downloads) : words.downloads(downloads)),
  ].filter(Boolean);
  const label = words.actionsFor(name);

  return (
    <Line
      link={link}
      end={
        <>
          {upload && upload.state !== 'checking' && <StopButton label={sending.cancel(upload.name)} onClick={onCancel} />}
          {unfinished && <StopButton label={sending.clear(replacement?.name ?? name)} onClick={onClear} />}
          {ready && (
            <Menu label={label} trigger={<IconButton size="sm" label={label}><MoreHorizontal aria-hidden="true" /></IconButton>}>
              <MenuItem icon={<Pencil aria-hidden="true" />} disabled={!settled} onSelect={onEdit}>{words.edit}</MenuItem>
              {!link && settled && <MenuItem icon={<Replace aria-hidden="true" />} onSelect={onReplace}>{words.replace}</MenuItem>}
              {!(first && last) && (
                <>
                  <MenuItem icon={<ArrowUp aria-hidden="true" />} disabled={first} onSelect={() => onMove(-1)}>{hubPassSpace.order.up}</MenuItem>
                  <MenuItem icon={<ArrowDown aria-hidden="true" />} disabled={last} onSelect={() => onMove(1)}>{hubPassSpace.order.down}</MenuItem>
                </>
              )}
              {canRemove && !upload && (
                <>
                  <MenuSeparator />
                  <MenuItem tone="danger" icon={<Trash2 aria-hidden="true" />} onSelect={onRemove}>{words.remove}</MenuItem>
                </>
              )}
            </Menu>
          )}
        </>
      }
    >
      {settled ? (
        <button type="button" aria-label={words.editThis(name)} title={name} onClick={onEdit} className="-ml-1.5 flex max-w-full items-center gap-2 rounded-md px-1.5 text-left transition-colors duration-150 hover:bg-st-fill coarse:min-h-10">
          <span className={nameClass}>{name}</span>
          <Pencil aria-hidden="true" className="size-3.5 shrink-0 text-st-fg-3" />
        </button>
      ) : <p className={nameClass}>{name}</p>}
      {ready && (
        <div className="flex min-h-8 flex-wrap items-center gap-x-4 text-ui-sm tabular-nums text-st-fg-2">
          {facts.map((fact) => <span key={String(fact)}>{fact}</span>)}
          {video && <span className="min-w-0 truncate">{video}</span>}
          {settled && !description && !editing && <AddDescription ref={opener} title={name} onClick={open} />}
        </div>
      )}
      {settled && editing ? (
        <InPlaceForm label={about.label(name)} value={description ?? ''} max={SPACE_LIMITS.fileDescriptionLength} action={about.save} onSave={(text) => onDescribe(text || null)} failed={(error) => hubError(error, about.failed)} onClose={close} />
      ) : description && (
        <div className="flex items-start gap-1">
          <p className="min-w-0 break-words text-ui-sm text-st-fg-2">{description}</p>
          {settled && <IconButton ref={opener} size="sm" label={about.edit(name)} onClick={open} className="-my-1.5"><Pencil aria-hidden="true" /></IconButton>}
        </div>
      )}
      {upload && <UploadState upload={upload} onRetry={onRetry} />}
      {unfinished && <p className="mt-0.5 text-ui-sm text-st-warning-fg">{replacement ? sending.unfinishedNew : sending.unfinished}</p>}
    </Line>
  );
}
