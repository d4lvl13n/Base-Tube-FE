import { describeUploadError, uploadErrorCopyFor } from '../../../components/upload/uploadCopy';
import { uploadPhase, type UploadPhase } from '../../../components/upload/uploadPhase';
import type { UploadQueueViewEntry } from '../../../hooks/useUploadQueue';
import { hubUploads } from '../../copy/hubUploads';

const words = hubUploads.file;

interface UploadState {
  phase: UploadPhase;
  label: string;
  /** What went wrong and what to do, only when something did. */
  detail: string | null;
  /** Only while bytes move. */
  percent: number | null;
}

/** Where one running upload stands, in the words of the drafts. */
export function uploadState(entry: UploadQueueViewEntry, canceling: boolean): UploadState {
  const phase = uploadPhase(entry);
  const told = (label: string, detail: string | null = null, percent: number | null = null) => ({ phase, label, detail, percent });

  // A cancellation is not done until the server says so.
  if (canceling) return told(words.canceling);
  if (phase === 'ready') return told(words.ready);
  if (phase === 'processing') return told(words.processing);
  if (phase === 'failed') {
    const reason = describeUploadError(entry.errorCode, entry.errorMessage);
    // Told before "canceled": the row is in that state because the cancellation did not take.
    if (entry.errorCode === 'UPLOAD_ABORT_FAILED') return told(words.notCanceled, reason);
    if (entry.status === 'aborted') return told(words.canceled);
    // Sending it again could make a second video: this one has its own instruction.
    if (entry.status === 'held') return told(words.notConfirmed, entry.creatorDraft ? words.notConfirmedDetail : words.notConfirmedRemove);
    if (entry.videoStatus === 'failed') return told(words.processingFailed);
    return told(words.failed, reason);
  }
  switch (entry.status) {
    case 'reselect_required':
      return told(words.needsFile);
    case 'auth_required':
      return told(words.signIn, words.signInDetail);
    case 'retry_wait':
      // The queue acts on its own: a cause it does not know must not ask for anything.
      return told(words.retrying, uploadErrorCopyFor(entry.errorCode));
    case 'uploading':
      return told(words.uploading(entry.progress), null, entry.progress);
    default:
      return told(words.waiting);
  }
}
