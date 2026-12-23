/**
 * Every sentence a creator can read about an upload, in one place.
 *
 * Two rules hold this file together:
 *
 *   1. A message says what happened AND what to do next. "Failed" is not a
 *      message; "This file is over the 2 GB limit" is.
 *   2. Nothing the server says reaches the screen, neither its code nor its
 *      message: both are written for us ("Upload capabilities are unavailable").
 *      A code is translated here, and an unknown one gets a sentence of ours.
 *
 * Style: sentence case, no exclamation marks, no emoji, ≤ 120 characters, words
 * a creator uses. No "slot", "in flight", "storage" or "service".
 */

export const uploadCopy = {
  /**
   * A reload drops the browser's handle on the file. The bytes already in
   * storage are still ours — only the missing parts get sent again — and that
   * is the part worth saying, because "reselect" otherwise reads as "start over".
   */
  reselectRequired:
    'The page was reloaded. Choose the same file again: only the missing parts are uploaded.',

  /** A transient network failure the queue will retry on its own. */
  retryWait: 'The connection was lost. The upload starts again by itself.',

  /** The server's concurrency verdict: 8 unfinished uploads per creator. */
  admissionBusy: 'You can upload 8 videos at once. This one starts when another is done.',

  /**
   * The server answered the initialization ambiguously, so we cannot tell
   * whether an upload exists. Retrying could duplicate it; removing cannot.
   */
  unconfirmedStart:
    'We couldn’t confirm that this upload started. Remove it, then add the file again.',

  fileTooLarge: 'This file is over the 2 GB limit.',
  unsupportedType: 'We accept MP4, MOV and AVI files.',

  /** The bytes arrived but no decoder could make a video out of them. */
  unplayableFile: 'We can’t read this video. The file may be damaged. Export it again as MP4, then add it.',

  /** The file on disk changed underneath an in-flight upload. */
  fileChanged: 'The file changed during the upload. Add it again.',

  /** Transcoding gave up after its retries. Our fault, and it is retryable. */
  processingFailed:
    'We couldn’t process this video. Try again from your videos, or add the file again.',

  intakePaused: 'Uploads are paused for maintenance. Try again in a few minutes.',
  storageBusy: 'Our servers are busy. The upload starts again by itself.',
  wrongChannel: 'Choose one of your own channels.',

  /** Parts are in storage; the server has not acknowledged all of them yet. */
  confirmingParts: 'Almost done. We’re checking that the whole file arrived.',

  /** The same file is already on its way up under another queue entry. */
  duplicateAttempt: 'This file is already uploading. Check the queue before adding it again.',

  /** Cancel was requested but the transfer did not stop. */
  abortFailed: 'We couldn’t stop this upload. It may still finish.',

  signInRequired: 'Sign in to continue.',
  /** The session expired mid-upload; one silent renewal did not help. Nothing is lost. */
  sessionExpired: 'Sign in again to continue. Your progress is kept.',
  invalidFilename: 'Rename the file without slashes or control characters.',

  /** Last resort: still says what to do, even when we do not know what broke. */
  unknownFailure: 'Something went wrong with this upload. Add the file again.',
} as const;

export type UploadCopyKey = keyof typeof uploadCopy;

/**
 * Every error code the upload path can put in front of a creator.
 *
 * Keys come from three places: the backend's `UploadErrorCode` /
 * `UploadRowErrorCode`, the SDK's own `DirectUploadError` codes, and the
 * client-side file rejections in `@basetube/api`'s `validation.ts`.
 */
const ERROR_COPY: Record<string, string> = {
  // ── backend, 400 ────────────────────────────────────────────────────────
  INVALID_UPLOAD_METADATA: uploadCopy.unsupportedType,
  UPLOAD_FILE_TOO_LARGE: uploadCopy.fileTooLarge,
  UPLOAD_PARTS_INVALID: uploadCopy.confirmingParts,
  // 413 has no JSON envelope — it is the reverse proxy's body-size verdict.
  PAYLOAD_TOO_LARGE: uploadCopy.fileTooLarge,

  // ── backend, 403 / 409 ──────────────────────────────────────────────────
  CHANNEL_FORBIDDEN: uploadCopy.wrongChannel,
  IDEMPOTENCY_CONFLICT: uploadCopy.duplicateAttempt,
  UPLOAD_INITIALIZATION_UNKNOWN: uploadCopy.unconfirmedStart,

  // ── backend, 422 / 429 / 503 ────────────────────────────────────────────
  MEDIA_VALIDATION_FAILED: uploadCopy.unplayableFile,
  MEDIA_SIZE_MISMATCH: uploadCopy.fileChanged,
  UPLOAD_ADMISSION_BUSY: uploadCopy.admissionBusy,
  UPLOAD_INTAKE_PAUSED: uploadCopy.intakePaused,
  STORAGE_UNAVAILABLE: uploadCopy.storageBusy,

  // ── processing ──────────────────────────────────────────────────────────
  PROCESSING_RETRIES_EXHAUSTED: uploadCopy.processingFailed,

  // ── SDK transfer ────────────────────────────────────────────────────────
  FILE_RESELECT_REQUIRED: uploadCopy.reselectRequired,
  PART_CONFIRMATION_PENDING: uploadCopy.confirmingParts,
  NETWORK_ERROR: uploadCopy.retryWait,
  STORAGE_NETWORK_ERROR: uploadCopy.retryWait,
  UPLOAD_INTERRUPTED: uploadCopy.retryWait,
  UPLOAD_INITIALIZATION_TIMEOUT: uploadCopy.retryWait,
  SIGNED_LENGTH_MISMATCH: uploadCopy.fileChanged,
  CAPABILITY_INVALID: uploadCopy.unknownFailure,
  UPLOAD_STATE_INVALID: uploadCopy.unknownFailure,
  UPLOAD_ABORT_FAILED: uploadCopy.abortFailed,

  // ── client-side file rejection ──────────────────────────────────────────
  UNSUPPORTED_TYPE: uploadCopy.unsupportedType,
  FILE_TOO_LARGE: uploadCopy.fileTooLarge,
  INVALID_FILENAME: uploadCopy.invalidFilename,

  // ── legacy upload/edit paths ────────────────────────────────────────────
  INVALID_VIDEO_FORMAT: uploadCopy.unsupportedType,
  VIDEO_UPLOAD_FAILED: uploadCopy.retryWait,
  FILE_UPLOAD_ERROR: uploadCopy.unknownFailure,
  UNAUTHORIZED: uploadCopy.signInRequired,
  AUTH_REQUIRED: uploadCopy.sessionExpired,

  // ── creator drafts (base-be/docs/CREATOR_DRAFTS_API.md) ─────────────────
  UPLOAD_EXPIRED: 'This upload expired. Your details are kept. Choose the file again.',
  DRAFT_UPLOAD_ACTIVE: 'This video is still uploading. Wait for it to finish, or cancel it first.',
  DRAFT_VIDEO_REPLACEMENT_UNSUPPORTED: 'The file of this video can’t be replaced anymore.',
  DRAFT_DELETED: 'This draft was deleted.',
  DRAFT_NOT_FOUND: 'This draft no longer exists.',
  INVALID_DRAFT_METADATA: 'Check the title, description and tags, then try again.',
  INVALID_THUMBNAIL: 'This image couldn’t be read. Choose a JPG or PNG.',
  INVALID_DRAFT_ASSET: 'This image couldn’t be read. Choose a JPG or PNG.',
  THUMBNAIL_TOO_LARGE: 'This image is over the 5 MB limit.',
  DRAFT_ASSET_NOT_READY: 'The thumbnail is still being saved. Try again in a moment.',
  ASSET_STATE_CONFLICT: 'The thumbnail is still being saved. Try again in a moment.',
  // Legacy edits on a video that belongs to a draft (Videos Management).
  DRAFT_WORKFLOW_REQUIRED: 'This video is still a draft. Make this change in Add videos.',
  EXPLICIT_PUBLICATION_REQUIRED: 'Publish this video from Add videos.',
};

/** Longest server sentence we are willing to hand to a creator unedited. */
const MAX_SERVER_MESSAGE_LENGTH = 160;

/**
 * True when a server-supplied string is a sentence rather than debris.
 *
 * Anything longer than a couple of lines, anything carrying a stack frame, and
 * anything that is really a serialized payload is machine talk: it names files,
 * fields and status codes the creator cannot act on.
 */
export function isReadableServerMessage(message: unknown): message is string {
  if (typeof message !== 'string') return false;
  const trimmed = message.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_SERVER_MESSAGE_LENGTH) return false;
  // Newlines mean a stack trace or a multi-line dump, never a sentence.
  if (/[\n\r]/.test(trimmed)) return false;
  // JSON, or a fragment of it.
  if (/^[[{"]/.test(trimmed) || /"[a-z_]+"\s*:/i.test(trimmed)) return false;
  // Stack frames and module paths.
  if (/\bat\s+\S+\s*\(|\.[jt]sx?:\d+|\bError:\s/.test(trimmed)) return false;
  // Axios's own filler, which says nothing a creator can use.
  if (/^Request failed with status code/i.test(trimmed)) return false;
  // A name from the code: `UPLOAD_STATE_INVALID`, `declared_size`, `declaredSizeBytes`.
  if (/\b[A-Za-z0-9]+_[A-Za-z0-9_]+\b|\b[a-z]+[A-Z]\w*/.test(trimmed)) return false;
  return true;
}

/** The mapped sentence for a code, or null when the code is new to us. */
export function uploadErrorCopyFor(code: string | null | undefined): string | null {
  return (code && ERROR_COPY[code]) || null;
}

/**
 * The sentence for an upload error. `unknown` is what the screen says of a code it does not
 * know, when "add the file again" is not the thing to do there. It is ours, never the server's.
 */
export function describeUploadError(code: string | null | undefined, unknown: string = uploadCopy.unknownFailure): string {
  return uploadErrorCopyFor(code) ?? unknown;
}
