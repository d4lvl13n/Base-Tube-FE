import { PassApiError } from '../../../../api/pass';
import type { PassErrorAction } from '../../../../utils/passErrorMessages';
import { hubCreatePass as words } from '../../../copy/hubCreatePass';

export interface PassProblem {
  code: string | null;
  message: string;
  /** What fixes it, elsewhere: connect YouTube, look at the channel, connect a wallet. */
  action: PassErrorAction;
  /** It is about the videos: they are chosen in another step. */
  videos: boolean;
  /** The draft takes no more changes: they can only be given up. */
  frozen: boolean;
}

const ABOUT_VIDEOS = ['PASS_URL_ALREADY_USED', 'VIDEO_OWNERSHIP_VERIFICATION_FAILED', 'UNSUPPORTED_PLATFORM', 'PASS_CONTENT_INVALID'];
const FROZEN = ['PASS_TERMS_FROZEN', 'PASS_NOT_DRAFT'];

/** `src/api/pass` has already read the answer: its code is on the error, and reading it twice would lose it. */
export function passProblem(error: unknown): PassProblem {
  const { code, message, action } = error instanceof PassApiError ? error : { code: null, message: '', action: null };
  // A refusal without words of our own: the server's sentence says more than a general one.
  const known = code ? words.errors[code] ?? (code === 'UNKNOWN' ? undefined : message) : undefined;
  const among = (codes: string[]) => code !== null && codes.includes(code);
  return { code, message: known || words.tryAgain, action, videos: among(ABOUT_VIDEOS), frozen: among(FROZEN) };
}
