// The member space of a Content Pass: a copy, as is, of backend/src/modules/passSpace/types.ts.
// docs/product/PASS_MEMBER_SPACE_SPEC.md owns the rules. Changes here must stay additive.
//
// Every answer: { success: true, data: <type below> } | { success: false, error: { code, message, field? } }
// Dates are ISO 8601 (UTC). Texts are plain text, not HTML: escape them.
//
// NEVER in a response: src_url, a storage key, a link target or a signed address (except the answer
// of "open a file"), an email address, another person's progress, downloads or purchase.

// ---------------------------------------------------------------------------------------------
// Limits (the server checks them; the page shows them)
// ---------------------------------------------------------------------------------------------

export const SPACE_LIMITS = {
  messageLength: 1000,
  noteLength: 500,
  reportReasonLength: 1000,
  fileNameLength: 120,
  fileDescriptionLength: 300,
  linkLength: 2048,
  itemsPerPass: 20,
  bytesPerFile: 500 * 1024 * 1024,
  bytesPerPass: 2 * 1024 * 1024 * 1024,
  uploadPartBytes: 64 * 1024 * 1024,
  threadsPerPage: 20,
} as const;

export type SpaceRole = 'creator' | 'buyer';

export type PassSpaceErrorCode =
  // Any route
  | 'UNAUTHORIZED' // 401
  | 'PASS_NOT_FOUND' // 404 unknown pass, someone else's draft
  | 'PASS_REQUIRED' // 403 signed in without the pass
  | 'INVALID_BODY' // 400, see `field`
  | 'RATE_LIMITED' // 429
  | 'NOT_BUILT' // 501
  | 'PASS_SPACE_FAILED' // 500
  // Discussion
  | 'MESSAGE_NOT_FOUND' // 404
  | 'INVALID_MESSAGE' // 400 empty, or over 1,000 characters
  | 'ACCOUNT_MUTED' // 403
  | 'NOT_YOUR_MESSAGE' // 403 edit: the author only; delete: the author or the creator
  | 'INVALID_CURSOR' // 400
  // Files
  | 'FILE_NOT_FOUND' // 404
  | 'FILE_TYPE_REFUSED' // 400
  | 'FILE_TOO_LARGE' // 400
  | 'FILE_LIMIT_REACHED' // 409 20 items, or 2 GB per pass
  | 'FILE_SIZE_MISMATCH' // 409 what arrived is not what was announced
  | 'FILE_NOT_READY' // 409
  | 'UPLOAD_NOT_FOUND' // 409 cancelled, failed or older than 24 hours
  | 'INVALID_LINK' // 400
  | 'FILE_PROMISED' // 409 the pass has been sold: replace, do not remove
  | 'ORDER_STALE' // 409 the list changed meanwhile
  | 'STORAGE_UNAVAILABLE' // 503
  // Note, emails
  | 'INVALID_NOTE' // 400 over 500 characters
  | 'UPDATE_NOT_PENDING' // 409 "Don't send" came too late, or was already pressed
  | 'INVALID_TOKEN' // 400 stop link
  // Reports
  | 'INVALID_REPORT' // 400
  | 'NOTHING_TO_REPORT'; // 404

// ---------------------------------------------------------------------------------------------
// GET /api/v1/pass-space/:passId — the page in one request
// ---------------------------------------------------------------------------------------------

export interface SpaceMember {
  /** "Member No. 12". Never "12 of 100": it can exceed the number of passes. */
  number: number;
  joinedAt: string;
}

export interface SpaceNote {
  body: string;
  updatedAt: string;
}

export interface SpaceVideoProgress {
  /**
   * Where they were. Start playback 5 seconds before: max(0, positionSeconds - 5).
   * 0 when the video starts from the beginning: finished, or under 30 seconds watched.
   */
  positionSeconds: number;
  finished: boolean;
}

export interface SpaceVideo {
  id: string;
  title: string | null;
  description: string | null;
  thumbnailUrl: string | null;
  /** Seconds; null when unknown. */
  duration: number | null;
  /** 1, 2, 3… in the creator's order. The list is already sorted. */
  position: number;
  isNew: boolean;
  /** null: never started. */
  progress: SpaceVideoProgress | null;
}

/** "3 of 8 finished" */
export interface SpaceProgress {
  finished: number;
  total: number;
}

export interface SpaceFile {
  id: string;
  kind: 'file' | 'link';
  /** The title. The name of the file itself is only for its creator. */
  name: string;
  /** What it is for, in the creator's words. */
  description: string | null;
  /** null for a link. */
  sizeBytes: number | null;
  /** Lower case, without the dot ("pdf"); null for a link. */
  extension: string | null;
  /** The video it goes with, if any. */
  videoId: string | null;
  isNew: boolean;
}

export interface PassSpace {
  role: SpaceRole;
  /** null for the creator; also null in the rare case where the number could not be given yet. */
  member: SpaceMember | null;
  note: SpaceNote | null;
  videos: SpaceVideo[];
  progress: SpaceProgress;
  /** The video the page opens on; null when the pass has no video. */
  resumeVideoId: string | null;
  files: SpaceFile[];
  /** Messages people can read, answers included. */
  discussion: { total: number };
  /** "Email me when there is something new". Always false for the creator, who gets none. */
  emails: { on: boolean };
}

// PUT /api/v1/pass-space/:passId/emails — holders only (the creator gets 403 PASS_REQUIRED)

export interface SetEmailsRequest {
  on: boolean;
}

export interface EmailsState {
  on: boolean;
}

// ---------------------------------------------------------------------------------------------
// Discussion
// ---------------------------------------------------------------------------------------------

export interface DiscussionAuthor {
  name: string;
  pictureUrl: string | null;
  /** null for the creator and for someone who no longer holds the pass. */
  number: number | null;
  isCreator: boolean;
  isYou: boolean;
}

export interface DiscussionMessage {
  id: number;
  /** The message that started the thread; null when this one did. */
  threadId: number | null;
  /** The video it was written under, if it is still in the pass. */
  video: { id: string; title: string | null } | null;
  /** null when deleted. */
  author: DiscussionAuthor | null;
  /** null when deleted: show "Message deleted". */
  body: string | null;
  deleted: boolean;
  createdAt: string;
  editedAt: string | null;
  canEdit: boolean;
  canDelete: boolean;
}

export interface DiscussionThread extends DiscussionMessage {
  /** The creator's answers first, then oldest first. The list gives the first 20; answerCount has them all. */
  answers: DiscussionMessage[];
  answerCount: number;
}

/** GET /pass-space/:passId/discussion?cursor= — newest thread first, 20 per page. */
export interface DiscussionPage {
  threads: DiscussionThread[];
  nextCursor: string | null;
  total: number;
}

/** GET /pass-space/discussions?filter=yours|all&cursor= — all the passes a person holds, last written in first, 20 per page. */
export interface MyThread extends DiscussionThread {
  pass: { id: string; title: string };
  /** Someone else wrote in it since this person last read. */
  isNew: boolean;
}

export interface MyDiscussions {
  threads: MyThread[];
  nextCursor: string | null;
  /** `yours`: the threads they started or answered in. */
  filter: 'yours' | 'all';
  /** Their own threads with something new, on every page. */
  unread: number;
  /** To send back once the list is on screen. */
  readAt: string;
}

/** POST /pass-space/discussions/read */
export interface ReadDiscussionsRequest {
  at: string;
}

/** POST /pass-space/:passId/discussion (201). An answer to an answer joins the same thread. */
export interface PostMessageRequest {
  body: string;
  videoId?: string | null;
  /** The message being answered. */
  answerTo?: number | null;
}

/** PATCH /pass-space/:passId/discussion/:messageId */
export interface EditMessageRequest {
  body: string;
}

export interface MessageResult {
  message: DiscussionMessage;
  total: number;
}

/** DELETE /pass-space/:passId/discussion/:messageId */
export interface DeleteMessageResult {
  /** The "Message deleted" line that stays because it has answers; null when nothing stays. */
  message: DiscussionMessage | null;
  total: number;
}

/** POST …/discussion/:messageId/report, …/files/:fileId/report and …/note/report */
export interface ReportRequest {
  reason: string;
}

export interface ReportResult {
  reported: true;
  /** They already had an open report on it. */
  alreadyReported: boolean;
}

/** GET /creator/business/passes/:passId/discussion?filter=all|unanswered&cursor= */
export interface CreatorDiscussionPage extends DiscussionPage {
  filter: 'all' | 'unanswered';
  /** Threads a holder started that have no visible answer from the creator. */
  unanswered: number;
  settings: DiscussionSettings;
}

/** PUT /creator/business/passes/:passId/discussion/settings — body: the same object. */
export interface DiscussionSettings {
  /** "3 new messages in <pass>", at most one per hour. */
  emailsOn: boolean;
}

// ---------------------------------------------------------------------------------------------
// Files
// ---------------------------------------------------------------------------------------------

/** POST /pass-space/:passId/files/:fileId/open */
export interface OpenedFile {
  kind: 'file' | 'link';
  /** The title; for a file, with its extension: the name it is saved under. */
  name: string;
  /** A download address valid 60 seconds, or the link's target (open it in a new tab, noopener noreferrer). */
  url: string;
  /** null for a link. */
  expiresAt: string | null;
}

/** What a visitor of the sale page sees: `included_files` of GET /passes/:id. */
export interface PublicPassFile {
  kind: 'file' | 'link';
  /** The title. */
  name: string;
  /** What the creator says of it. */
  description: string | null;
  /** "pdf"; null for a link. */
  extension: string | null;
  size_bytes: number | null;
}

export interface CreatorFile {
  id: string;
  kind: 'file' | 'link';
  /** The title. */
  name: string;
  /** The name on the creator's computer, which only they see; null for a link. */
  fileName: string | null;
  description: string | null;
  sizeBytes: number | null;
  extension: string | null;
  videoId: string | null;
  status: 'uploading' | 'ready' | 'failed';
  /** The link's target, for its creator; null for a file. */
  url: string | null;
  /** People who took it at least once. */
  downloads: number;
  /** A replacement on its way; holders keep the current file until it is ready. */
  replacement: { fileName: string; sizeBytes: number; startedAt: string } | null;
  /** False once the pass has been sold. */
  canRemove: boolean;
  addedAt: string;
}

/** GET …/files, and the answer of every change that has no other type. */
export interface CreatorFiles {
  files: CreatorFile[];
  usage: { items: number; bytes: number };
  limits: { items: number; bytesPerFile: number; bytesPerPass: number; extensions: string[] };
}

/** POST …/files (201) */
export interface AddFileRequest {
  /** The title: the only name buyers see. */
  name: string;
  description?: string | null;
  /** With its extension: "presets_v3.zip". */
  fileName: string;
  sizeBytes: number;
  videoId?: string | null;
}

/** POST …/files/:fileId/replace (201) */
export type ReplaceFileRequest = Pick<AddFileRequest, 'fileName' | 'sizeBytes'>;

/** Send part n of the file with PUT to its address, and keep the ETag header of each answer. */
export interface FileUpload {
  partBytes: number;
  parts: Array<{ partNumber: number; url: string }>;
  expiresAt: string;
}

export interface FileUploadStarted {
  file: CreatorFile;
  upload: FileUpload;
}

/** POST …/files/:fileId/complete. Can be repeated safely. */
export interface CompleteFileRequest {
  parts: Array<{ partNumber: number; etag: string }>;
}

/** POST …/files/links (201) */
export interface AddLinkRequest {
  name: string;
  description?: string | null;
  /** https only. */
  url: string;
  videoId?: string | null;
}

/** PATCH …/files/:fileId — only what is sent changes. `url` for links only. */
export interface EditFileRequest {
  name?: string;
  /** Plain text on one line, up to 300 characters. null or empty removes it. */
  description?: string | null;
  videoId?: string | null;
  url?: string;
}

export interface CreatorFileResult {
  file: CreatorFile;
}

/** PUT …/files/order — every file of the pass, once. */
export interface OrderFilesRequest {
  fileIds: string[];
}

// ---------------------------------------------------------------------------------------------
// The "new in your pass" email, and the note
// ---------------------------------------------------------------------------------------------

/** GET …/update, and the answer of …/update/cancel. "Your 12 holders get one email in 30 minutes." */
export interface PassUpdateState {
  update: {
    id: number;
    sendAfter: string;
    items: Array<{ type: 'video' | 'file'; id: string; name: string | null }>;
    /** People who hold the pass now and want the emails. */
    recipients: number;
  } | null;
}

/** POST …/update/cancel ("Don't send") — the id the creator saw. */
export interface CancelUpdateRequest {
  updateId: number;
}

/** PUT …/note — an empty body removes the note. GET …/note answers the same. */
export interface SaveNoteRequest {
  body: string;
}

export interface NoteState {
  note: SpaceNote | null;
}
