import { describeUploadError, uploadCopy } from '../../../components/upload/uploadCopy';
import type { ProcessingVideo } from '../../../hooks/useVideoProcessing';
import type { VideoStatus } from '../../../types/video';
import { hubVideos } from '../../copy/hubVideos';
import { isPlayable } from './videoFormat';

const words = hubVideos.processing;

type VideoPhase = 'ready' | 'processing' | 'failed';

export const phaseOf = (status?: VideoStatus): VideoPhase => (isPlayable(status) ? 'ready' : status === 'failed' ? 'failed' : 'processing');

/** The end the processing came to, null while it runs. */
export function verdictOf(row: ProcessingVideo | undefined): VideoStatus | null {
  const status = row?.status as VideoStatus | undefined;
  return status && phaseOf(status) !== 'processing' ? status : null;
}

/** What the server is doing with the file, null until it says so. There is no percentage: nobody knows it. */
export function processingStep(row: ProcessingVideo | undefined): string | null {
  if (!row) return null;
  const renditions = row.renditions ?? [];
  if (renditions.length === 0) return words.checking;
  const current = renditions.find(({ state }) => state === 'in_progress');
  if (current) return words.making(current.quality);
  const done = renditions.filter(({ state }) => state === 'verified').length;
  return done > 0 ? words.made(done, renditions.length) : words.waiting;
}

/** Why the processing failed. What the server says can be a machine's text: only a known or readable reason is shown. */
export function failureReason(row: ProcessingVideo | undefined): string {
  if (!row?.error) return words.failed;
  const reason = describeUploadError(row.error.code, row.error.message);
  return reason === uploadCopy.unknownFailure || reason === uploadCopy.processingFailed ? words.failed : reason;
}
