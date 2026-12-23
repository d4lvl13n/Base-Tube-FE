import { isReadableServerMessage } from '../../../components/upload/uploadCopy';
import { ErrorCode } from '../../../types/error';
import { common } from '../../copy/common';
import { hubVideos } from '../../copy/hubVideos';
import { WriteTimeoutError } from './writeQueue';

const words = hubVideos.errors;
const REFUSED: readonly unknown[] = [ErrorCode.VALIDATION_ERROR, ErrorCode.INVALID_INPUT];

/** What went wrong with a change, then what to do. A refusal is explained by the server itself. */
export function explain(what: string, failure: unknown): string {
  if (failure instanceof WriteTimeoutError) return `${what} ${words.slow}`;
  const { code, message } = (failure ?? {}) as { code?: unknown; message?: unknown };
  if (code === ErrorCode.NETWORK_ERROR) return `${what} ${common.tryAgainLater}`;
  if (REFUSED.includes(code) && isReadableServerMessage(message)) return `${what} ${message}`;
  return `${what} ${words.unknown}`;
}

/** Someone, or another tab, already deleted it. */
export const isGone = (failure: unknown): boolean => (failure as { code?: unknown } | null)?.code === ErrorCode.NOT_FOUND;
