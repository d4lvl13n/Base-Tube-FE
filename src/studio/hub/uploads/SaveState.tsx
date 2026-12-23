import React from 'react';
import { Check } from 'lucide-react';
import { hasPendingEdits } from '@basetube/api';
import { useUploadSession } from '../../../contexts/UploadQueueContext';
import type { DraftWorkspaceApi, WorkspaceDraft } from '../../../hooks/useDraftWorkspace';
import { common } from '../../copy/common';
import { hubUploads } from '../../copy/hubUploads';
import { Button, InfoTip, Working } from '../../ui';
import { isPublished, isThumbnailSaving } from './draftStatus';

const text = hubUploads.save;

/** Whether the words of a draft are saved. Nothing to press: they save themselves. */
export function SaveState({ draft, workspace }: { draft: WorkspaceDraft; workspace: DraftWorkspaceApi }) {
  const session = useUploadSession();
  const { key, record, runtime } = draft;
  // What this device promises after a reload depends on what its browser accepts to keep.
  const kept = workspace.durable && !runtime.persistFailed;
  const problem = (sentence: string, action?: React.ReactNode) => (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-st-warning-fg"><p>{sentence}</p>{action}</div>
  );

  switch (runtime.save) {
    case 'failed':
      return problem(runtime.saveError ? `${text.failed} ${runtime.saveError}` : text.failed, <Button size="sm" onClick={() => workspace.retrySave(key)}>{common.retry}</Button>);
    case 'offline':
      return problem(kept ? text.offlineKept : text.offlineLost);
    case 'auth_required':
      return problem(kept ? text.signIn : text.signInLost, <Button size="sm" onClick={() => void session.requestSignIn()}>{hubUploads.notices.signInAction}</Button>);
    case 'conflict':
      return problem(text.conflict);
    case 'invalid':
      return problem(text.invalid);
    default:
      break;
  }
  // Until the draft exists, a failure is told with its file.
  if (!record.draftId && ['failed', 'auth_required'].includes(runtime.create)) return null;
  if (!record.draftId || runtime.save !== 'idle' || hasPendingEdits(record.pending) || isThumbnailSaving(draft)) return <Working>{common.saving}</Working>;
  // The thumbnail asks for something itself: "Saved" would deny it.
  if (record.thumbnail?.status === 'failed') return null;
  return (
    <p className="flex items-center gap-1.5 text-st-fg-2">
      <Check aria-hidden="true" className="size-4" />
      {common.saved}
      {isPublished(draft) && <InfoTip label={hubUploads.list.published}>{text.live}</InfoTip>}
    </p>
  );
}
