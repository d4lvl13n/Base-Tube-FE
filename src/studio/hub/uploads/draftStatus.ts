/**
 * Two states, kept apart everywhere:
 *   technical   the file: waiting, uploading, processing, watchable, or something to do;
 *   editorial   the draft: private, or published.
 *
 * A percentage exists only while bytes move: nothing here guesses one for processing.
 */
import { describeUploadError } from '../../../components/upload/uploadCopy';
import { formatBytes } from '../../../components/upload/uploadPhase';
import type { WorkspaceDraft } from '../../../hooks/useDraftWorkspace';
import { hubUploads } from '../../copy/hubUploads';

const words = hubUploads.file;

type TechnicalTone = 'waiting' | 'active' | 'ready' | 'attention';

export type TechnicalAction =
  | 'none'
  | 'cancel'
  | 'sign_in'
  | 'choose_file'
  | 'retry_now'
  | 'send_again'
  | 'verify_cancel'
  | 'retry_processing'
  | 'retry_create';

export interface TechnicalState {
  /** Stable identity of the state: a new percentage does not change it. */
  key: string;
  /** Two or three words, for a list. */
  label: string;
  /** What happened and what to do, when the label does not say it all. */
  detail: string | null;
  tone: TechnicalTone;
  action: TechnicalAction;
  /** Bytes sent, only while they move. */
  percent: number | null;
  /** This device still has bytes to send: its tab must stay open. */
  transferring: boolean;
}

export interface StatusContext {
  cancelling: boolean;
  heldElsewhere: boolean;
  online: boolean;
}

const NETWORK_CODES = ['NETWORK_ERROR', 'STORAGE_NETWORK_ERROR', 'UPLOAD_INTERRUPTED', 'UPLOAD_INITIALIZATION_TIMEOUT'];

function state(key: string, label: string, tone: TechnicalTone, action: TechnicalAction, extra: Partial<TechnicalState> = {}): TechnicalState {
  return { key, label, detail: null, tone, action, percent: null, transferring: false, ...extra };
}

const expired = (code?: string | null) =>
  state('expired', words.expired, 'attention', 'send_again', {
    detail: code && code !== 'UPLOAD_EXPIRED' ? `${words.expiredDetail} ${words.support(code)}` : words.expiredDetail,
  });
const needsFile = (detail: string) => state('reselect', words.needsFile, 'attention', 'choose_file', { detail });
const creating = (extra?: Partial<TechnicalState>) => state('creating', words.waiting, 'waiting', extra?.transferring ? 'cancel' : 'none', extra);

export function technicalState(draft: WorkspaceDraft, context: StatusContext): TechnicalState {
  const { record, runtime, entry } = draft;
  const server = record.server;

  // The draft itself is not on the server yet.
  if (!record.draftId) {
    if (runtime.create === 'auth_required') return state('create-auth', words.signIn, 'attention', 'sign_in', { detail: words.signInDetail });
    if (runtime.create === 'failed') return state('create-failed', words.createFailed, 'attention', 'retry_create', { detail: runtime.createError });
    if (runtime.create === 'retry_wait') return state('create-retry', words.retrying, 'waiting', 'none');
    return creating({ transferring: !!entry });
  }

  // The server retired the attempt (cleanup or deletion) and refuses to resume it, so even a
  // local row that waits for its file reads as expired. An attempt started since on this device
  // (another upload id, or none yet) is told by the next part instead.
  const retired = !entry || entry.uploadId === server?.uploadId;
  if (server?.recovery.action === 'replace_file' && retired && !context.cancelling) return expired(server.recovery.code);

  if (entry && !server?.transferConfirmed && entry.videoId === null) {
    const told = transferState(entry, context);
    if (told) return told;
  }

  if (!server) return creating();

  switch (server.recovery.action) {
    case 'retry_processing':
      return state('processing-failed', words.processingFailed, 'attention', 'retry_processing', { detail: words.processingFailedDetail });
    case 'replace_file':
      return expired(server.recovery.code);
    case 'reselect_file':
      return needsFile(words.chooseUnknown);
    case 'contact_support':
      return state('support', words.needsHelp, 'attention', 'none', {
        detail: server.recovery.code ? `${words.needsHelpDetail} ${words.support(server.recovery.code)}` : words.needsHelpDetail,
      });
    default:
      break;
  }

  if (server.playbackReady) return state('playback', words.ready, 'ready', 'none');
  if (server.transferConfirmed) return state('received', words.processing, 'waiting', 'none');
  if (server.recovery.action === 'wait') return state('server-working', words.processing, 'waiting', 'none');
  if (server.uploadId === null) return state('no-file', words.noFile, 'attention', 'choose_file', { detail: words.noFileDetail });
  // An upload the server knows and this device does not: its bytes need the original file here.
  return needsFile(words.chooseUnknown);
}

/** This device has an attempt whose bytes the server has not confirmed yet. */
function transferState(entry: NonNullable<WorkspaceDraft['entry']>, context: StatusContext): TechnicalState | null {
  if (context.cancelling) return state('cancelling', words.canceling, 'waiting', 'none');
  if (entry.status === 'aborted') {
    return entry.errorCode === 'UPLOAD_ABORT_FAILED'
      ? state('cancel-uncertain', words.notCanceled, 'attention', 'verify_cancel', { detail: words.notCanceledDetail })
      : state('cancelled', words.canceled, 'attention', 'send_again', { detail: words.canceledDetail });
  }
  if (context.heldElsewhere) return state('other-tab', words.otherTab, 'waiting', 'none', { transferring: true });
  switch (entry.status) {
    case 'auth_required':
      return state('auth', words.signIn, 'attention', 'sign_in', { detail: words.signInDetail });
    case 'reselect_required': {
      // Nothing moves until the file is given back: closing the tab loses nothing. Begun in another
      // browser, the file cannot be checked here and is sent again in full: no promise to resume.
      const choose = entry.lastModified === 0 ? words.chooseRestart : words.chooseSame;
      return needsFile(choose(entry.filename, formatBytes(entry.sizeBytes)));
    }
    case 'queued':
    case 'reserving':
      return state('waiting', words.waiting, 'waiting', 'cancel', { transferring: true });
    case 'uploading':
      return state('sending', words.uploading(entry.progress), 'active', 'cancel', { percent: entry.progress, transferring: true });
    case 'retry_wait':
      return !context.online || NETWORK_CODES.includes(entry.errorCode ?? '')
        ? state('offline', words.offline, 'waiting', 'none', { detail: words.offlineDetail, transferring: true })
        : state('retrying', words.retrying, 'waiting', 'retry_now', { detail: describeUploadError(entry.errorCode, words.retryingDetail), transferring: true });
    case 'uploaded':
      return state('confirming', words.checking, 'waiting', 'none');
    case 'held':
      return state('held', words.notConfirmed, 'attention', 'none', { detail: words.notConfirmedDetail });
    case 'failed':
      return entry.errorCode === 'UPLOAD_EXPIRED'
        ? expired()
        : state('transfer-failed', words.failed, 'attention', 'send_again', { detail: describeUploadError(entry.errorCode) });
    default:
      return null;
  }
}

export function isPublished(draft: WorkspaceDraft): boolean {
  return draft.record.server?.publicationState === 'published';
}

/** The chosen thumbnail is on its way: neither saved nor refused. */
export function isThumbnailSaving({ record: { thumbnail } }: WorkspaceDraft): boolean {
  return !!thumbnail && thumbnail.status !== 'selected' && thumbnail.status !== 'failed';
}

/** The title to show for a draft in a list, never empty. */
export function displayTitle(draft: WorkspaceDraft): string {
  return draft.record.desired.title.trim() || draft.record.filename || hubUploads.draft.untitled;
}
