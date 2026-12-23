import { serverErrorBody } from '../../../utils/plainApiError';
import { profile } from '../../copy/profile';

const reasons = profile.claim.reasons;

/** Why a pass was not claimed, in our words. The server explains it by its text only. */
export function claimReason(error: unknown): string {
  const refusal = (error as { cause?: unknown } | null)?.cause ?? error;
  const { response } = (refusal ?? {}) as { response?: { status?: number; data?: unknown } };
  const said = serverErrorBody(response?.data).message ?? '';
  if (/original wallet/i.test(said)) return reasons.sameWallet;
  if (response?.status === 403 || /link the wallet/i.test(said)) return reasons.notLinked;
  if (/being prepared|in progress|awaiting/i.test(said)) return reasons.running;
  // A wallet holds one of each pass: the chain refuses a second one.
  if (/reverted|already|execution/i.test(said)) return reasons.alreadyThere;
  return reasons.other;
}
