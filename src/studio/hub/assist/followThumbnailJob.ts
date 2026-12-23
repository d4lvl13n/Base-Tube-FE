import { thumbnailApi, type ThumbnailJob } from '../../../api/thumbnail';
import { hubAssist } from '../../copy/hubAssist';

const text = hubAssist.thumbnailErrors;
const EVERY_MS = 2_500;
const LIMIT_MS = 10 * 60_000;

/** The job ended without images. Its message is ready to be shown. */
export class ThumbnailJobError extends Error {}

const pause = (signal: AbortSignal) => new Promise<void>((resolve) => {
  const timer = setTimeout(resolve, EVERY_MS);
  signal.addEventListener('abort', () => { clearTimeout(timer); resolve(); }, { once: true });
});

/**
 * Waits for the images of a creation that runs on the server. Null when `signal` stopped it.
 * It never asks for a second creation: each one counts toward the creator's daily limit.
 */
export async function followThumbnailJob(jobId: string, signal: AbortSignal): Promise<ThumbnailJob['result'] | null> {
  const end = Date.now() + LIMIT_MS;
  while (Date.now() < end) {
    await pause(signal);
    if (signal.aborted) return null;
    let job: ThumbnailJob | null = null;
    try {
      job = await thumbnailApi.getThumbnailJob(jobId, signal);
    } catch (failure) {
      // Gone, or not this creator's. Any other failed read says nothing about the job: read again.
      const status = (failure as { response?: { status?: number } }).response?.status;
      if (!signal.aborted && (status === 404 || status === 403)) throw new ThumbnailJobError(text.failed);
    }
    if (signal.aborted) return null;
    if (job?.status === 'completed') return job.result;
    if (job?.status === 'failed') throw new ThumbnailJobError(text.failed);
  }
  throw new ThumbnailJobError(text.tooLong);
}
