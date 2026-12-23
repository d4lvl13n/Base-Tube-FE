import type { DraftWorkspaceApi, WorkspaceDraft } from '../../../hooks/useDraftWorkspace';
import { localBlockers, serverBlockers, unknownBlocker } from '../../copy/hubUploads';
import { isPublished, isThumbnailSaving } from './draftStatus';

interface PublishState {
  can: boolean;
  /** The command is on its way. */
  sending: boolean;
  /** Its answer was lost: nobody knows yet if it worked. */
  unsure: boolean;
  /** What is missing, in sentences. Empty when it can be published, or already is. */
  missing: string[];
}

/** Whether a draft can be published now, and what it waits for. */
export function publishState(draft: WorkspaceDraft, workspace: DraftWorkspaceApi): PublishState {
  const { key, record: { server, publication }, runtime } = draft;
  const { ready, blockers } = workspace.readiness(key);
  const sending = runtime.publish === 'publishing';
  const unsure = runtime.publish === 'verifying' || (publication !== null && !sending);
  // The last words typed are saved by the publication itself: they do not hold it back.
  const onlySaving = blockers.every(({ source, code }) => source === 'local' && code === 'SAVE_PENDING');
  const can = !!server && server.canPublish && server.playbackReady && !isPublished(draft) && (ready || onlySaving) && !sending && !unsure;

  const sentences = blockers.map((blocker) => {
    // These are already said by the state of the save, or next to the field.
    if (blocker.code === 'AUTH_REQUIRED' && runtime.save === 'auth_required') return undefined;
    if (blocker.code === 'TITLE_INVALID' && runtime.save === 'invalid') return undefined;
    if (blocker.code === 'THUMBNAIL_UNSAVED' && isThumbnailSaving(draft)) return undefined;
    // It comes with the video, or after the choice this device still holds: never a second thing to wait for.
    if (blocker.code === 'THUMBNAIL_NOT_READY' && blockers.length > 1) return undefined;
    return blocker.source === 'local' ? localBlockers[blocker.code] : serverBlockers[blocker.code] ?? unknownBlocker(blocker.code);
  });
  const missing = can || isPublished(draft) || sending || unsure ? [] : Array.from(new Set(sentences.filter((sentence): sentence is string => !!sentence)));
  return { can, sending, unsure, missing };
}
