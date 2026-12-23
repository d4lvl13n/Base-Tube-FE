/**
 * The upload vocabulary, in one place.
 *
 * A file goes through four phases, and the creator has to be able to tell them
 * apart at a glance:
 *
 *   Uploading   bytes are still moving (this is the only phase with a %)
 *   Processing  every byte is in storage; the server is making the video
 *   Ready       the video is processed and watchable
 *   Failed      the upload or the processing gave up (or was cancelled)
 *
 * The old UI collapsed the middle two into "uploading 100%", which is how nine
 * finished videos could read as "processing 100%" forever.
 */
import type { UploadQueueViewEntry } from '../../hooks/useUploadQueue';

export type UploadPhase = 'uploading' | 'processing' | 'ready' | 'failed';

/** Statuses where the browser still has bytes to push (or is about to). */
const TRANSFERRING_STATUSES: readonly string[] = [
  'queued',
  'reselect_required',
  'auth_required',
  'reserving',
  'retry_wait',
  'uploading',
];

export function uploadPhase(entry: UploadQueueViewEntry): UploadPhase {
  if (entry.videoStatus === 'failed') return 'failed';
  if (['failed', 'held', 'aborted'].includes(entry.status)) return 'failed';
  if (entry.videoStatus === 'processed') return 'ready';
  if (TRANSFERRING_STATUSES.includes(entry.status)) return 'uploading';
  return 'processing';
}

/** File size in the unit a creator would say out loud. */
export function formatBytes(bytes: number): string {
  if (bytes >= 1_000_000_000) return `${(bytes / 1_000_000_000).toFixed(2)} GB`;
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  if (bytes >= 1_000) return `${(bytes / 1_000).toFixed(1)} KB`;
  return `${bytes} B`;
}
