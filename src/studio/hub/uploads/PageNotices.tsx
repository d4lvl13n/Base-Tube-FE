import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { RejectedUploadFile } from '@basetube/api';
import { describeUploadError } from '../../../components/upload/uploadCopy';
import { useUploadSession } from '../../../contexts/UploadQueueContext';
import type { DraftWorkspaceApi } from '../../../hooks/useDraftWorkspace';
import type { UploadQueueApi } from '../../../hooks/useUploadQueue';
import { common } from '../../copy/common';
import { hubUploads } from '../../copy/hubUploads';
import { Button, IconButton, Notice } from '../../ui';
import type { RefusedFiles } from './useAddVideos';
import { WaitingFiles } from './WaitingFiles';

const text = hubUploads.notices;

/** The files that share a reason are named together. */
function byReason(refused: readonly RejectedUploadFile[]): Array<[string, string[]]> {
  const reasons = new Map<string, string[]>();
  for (const { file, message } of refused) reasons.set(message, [...(reasons.get(message) ?? []), file.name]);
  return Array.from(reasons);
}

interface PageNoticesProps {
  workspace: DraftWorkspaceApi;
  queue: UploadQueueApi;
  files: RefusedFiles;
  onDismissFiles: () => void;
  onChooseWaiting: () => void;
  /** The open draft: what it already asks for itself is not asked twice. */
  openKey: string | undefined;
  openAsksSignIn: boolean;
}

/** What concerns all the uploads, or none of the drafts in the list. */
export function PageNotices({ workspace, queue, files, onDismissFiles, onChooseWaiting, openKey, openAsksSignIn }: PageNoticesProps) {
  const session = useUploadSession();
  const [reading, setReading] = useState(false);
  const readAgain = async () => { setReading(true); await workspace.retryList(); setReading(false); };
  const waiting = workspace.waitingForFile;
  const keepsNothing = !workspace.durable || workspace.items.some(({ runtime }) => runtime.persistFailed);
  const dismiss = <IconButton size="sm" label={hubUploads.add.dismiss} onClick={onDismissFiles}><X aria-hidden="true" /></IconButton>;
  return (
    <div className="mb-6 space-y-2 empty:hidden">
      {queue.authRequired && !openAsksSignIn && (
        <Notice tone="warning" title={text.signIn} action={<Button size="sm" onClick={() => void session.requestSignIn()}>{text.signInAction}</Button>} />
      )}
      {keepsNothing && <Notice tone="warning">{text.notKept}</Notice>}
      {queue.persistenceError && <Notice tone="warning">{queue.persistenceError}</Notice>}
      {queue.actionError && <Notice tone="danger">{describeUploadError(queue.actionError.code, queue.actionError.message)}</Notice>}
      {workspace.listError && <Notice tone="danger" action={<Button size="sm" loading={reading} onClick={() => void readAgain()}>{common.retry}</Button>}>{workspace.listError}</Notice>}
      {files.refused.length > 0 && (
        <Notice tone="warning" title={hubUploads.add.refused(files.refused.length)} action={dismiss}>
          {byReason(files.refused).map(([reason, names]) => (
            <p key={reason}><span className="text-st-fg">{hubUploads.add.names(names)}</span>{' '}{reason}</p>
          ))}
        </Notice>
      )}
      {files.unmatched.length > 0 && (
        <Notice tone="warning" title={hubUploads.add.names(files.unmatched.map(({ name }) => name))} action={dismiss}>
          <p>{hubUploads.add.unmatched(files.unmatched.length)}</p>
        </Notice>
      )}
      {(waiting.length > 1 || (waiting.length === 1 && waiting[0].key !== openKey)) && <WaitingFiles workspace={workspace} onChoose={onChooseWaiting} />}
    </div>
  );
}
