import { hubAssist } from '../../copy/hubAssist';
import { ThumbnailJobError } from './followThumbnailJob';

const text = hubAssist.thumbnailErrors;

interface ServerError {
  response?: { status?: number; data?: { message?: string; error?: { code?: string; message?: string; resetsAt?: string } } };
}

/** What went wrong, in words with a next step, from the server's answer. */
export function thumbnailError(failure: unknown): string {
  if (failure instanceof ThumbnailJobError) return failure.message;
  const { response } = (failure ?? {}) as ServerError;
  if (!response) return text.offline;
  const { code, message, resetsAt } = response.data?.error ?? {};
  if (response.status === 402 || code === 'INSUFFICIENT_CREDITS') return text.credits;
  if (code === 'QUOTA_EXCEEDED' || code === 'ANONYMOUS_QUOTA_EXCEEDED') {
    const time = resetsAt ? new Date(resetsAt) : null;
    return time && !Number.isNaN(time.getTime()) ? text.limitUntil(time.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })) : text.limit;
  }
  if (message || response.data?.message) return (message || response.data?.message)!;
  return response.status === 429 ? text.busy : text.failed;
}
