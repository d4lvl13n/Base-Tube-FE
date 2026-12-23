import { plainApiError } from '../../utils/plainApiError';
import { hubErrors } from '../copy/hubErrors';

/**
 * What a creator reads when the server refuses or fails: our sentence for the code of its answer,
 * else for what any page can meet (signed out, no connection, too many requests), else `failed`.
 * The server's own text is written for developers: it never reaches the screen.
 */
export function hubError(error: unknown, failed: string): string {
  const { code, message } = plainApiError(error, failed, { serverText: false });
  // `src/api/pass` has already read the answer: the code is then on the error itself.
  const known = code ?? (error as { code?: unknown } | null)?.code;
  return (typeof known === 'string' && hubErrors.codes[known]) || message;
}
