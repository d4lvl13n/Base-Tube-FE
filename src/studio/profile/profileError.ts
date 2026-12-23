import { plainApiError } from '../../utils/plainApiError';
import { profile } from '../copy/profile';

/** What a person reads when the server refuses or fails: our words, never the server's own text. */
export function profileError(error: unknown, failed: string): string {
  const { code, message } = plainApiError(error, failed, { serverText: false });
  return (code && profile.codes[code]) || message;
}
