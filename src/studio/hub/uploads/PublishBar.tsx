import React, { useId } from 'react';
import { Trash2 } from 'lucide-react';
import { useUploadSession } from '../../../contexts/UploadQueueContext';
import type { DraftWorkspaceApi, WorkspaceDraft } from '../../../hooks/useDraftWorkspace';
import { hubUploads } from '../../copy/hubUploads';
import { Button, IconButton, Working } from '../../ui';
import { isPublished } from './draftStatus';
import { publishState } from './publishState';
import { PublishedActions } from './PublishedActions';
import { SaveState } from './SaveState';

const text = hubUploads.publish;

/** Always in view: what is saved, what is missing, and the button that publishes. */
export function PublishBar({ draft, workspace, onDelete }: { draft: WorkspaceDraft; workspace: DraftWorkspaceApi; onDelete: () => void }) {
  const session = useUploadSession();
  const missingId = useId();
  const { key, record, runtime } = draft;
  const { can, sending, unsure, missing } = publishState(draft, workspace);
  const published = isPublished(draft);

  return (
    <footer className="sticky bottom-0 z-10 -mb-4 mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 bg-st-surface py-4 text-ui-sm max-md:bottom-[calc(var(--st-tabbar)+env(safe-area-inset-bottom))]">
      <div aria-live="polite" className="min-w-0 flex-1 basis-60 space-y-1">
        <SaveState draft={draft} workspace={workspace} />
        {missing.length > 0 && <p id={missingId} className="text-st-fg-2">{missing.join(' ')}</p>}
        {runtime.publishError && (
          <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-st-danger-fg">
            <p>{runtime.publishError}</p>
            {runtime.publish === 'auth_required' && <Button size="sm" onClick={() => void session.requestSignIn()}>{hubUploads.notices.signInAction}</Button>}
          </div>
        )}
      </div>
      <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
        {unsure ? (
          <>
            <Working>{text.checking}</Working>
            {runtime.publish !== 'verifying' && <Button size="sm" onClick={() => workspace.verifyPublication(key)}>{text.checkAgain}</Button>}
          </>
        ) : published ? (
          <PublishedActions draft={draft} videoId={record.server!.videoId} workspace={workspace} onDelete={onDelete} />
        ) : (
          <>
            <IconButton label={hubUploads.remove.draft} onClick={onDelete}><Trash2 aria-hidden="true" /></IconButton>
            <Button variant="primary" disabled={!can} loading={sending} aria-describedby={missing.length ? missingId : undefined} onClick={() => void workspace.publish(key)}>{text.action}</Button>
          </>
        )}
      </div>
    </footer>
  );
}
