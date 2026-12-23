import { hubAssist } from '../../copy/hubAssist';
import { ThumbnailJobError } from './followThumbnailJob';

const text = hubAssist.thumbnailErrors;

interface ServerError {
  response?: { status?: number; data?: { error?: { code?: string; resetsAt?: string } } };
}

/** What went wrong, in our words with a next step. The server's own text never reaches the screen. */
export function thumbnailError(failure: unknown): string {
  if (failure instanceof ThumbnailJobError) return failure.message;
  const { response } = (failure ?? {}) as ServerError;
  if (!response) return text.offline;
  const { code, resetsAt } = response.data?.error ?? {};
  if (response.status === 402 || code === 'INSUFFICIENT_CREDITS') return text.credits;
  if (code === 'QUOTA_EXCEEDED' || code === 'ANONYMOUS_QUOTA_EXCEEDED') {
    const time = resetsAt ? new Date(resetsAt) : null;
    return time && !Number.isNaN(time.getTime()) ? text.limitUntil(time.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })) : text.limit;
  }
  if (response.status === 413) return text.photoTooLarge;
  if (response.status === 400 || response.status === 422) return text.refused;
  return response.status === 429 ? text.busy : text.failed;
}
