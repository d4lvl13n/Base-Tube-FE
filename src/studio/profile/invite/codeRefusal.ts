import { serverErrorBody } from '../../../utils/plainApiError';
import { profile } from '../../copy/profile';
import { profileError } from '../profileError';

const { refused, applyFailed } = profile.invite;

/** Why a friend's code was not accepted, in our words. The server explains it by its text only. */
export function codeRefusal(error: unknown): string {
  const failure = error as { response?: { data?: unknown }; message?: string } | null;
  const said = serverErrorBody(failure?.response?.data).message ?? failure?.message ?? '';
  if (/not found/i.test(said)) return refused.unknown;
  if (/your own|self.?referral/i.test(said)) return refused.own;
  if (/already applied/i.test(said)) return refused.used;
  return profileError(error, applyFailed);
}
