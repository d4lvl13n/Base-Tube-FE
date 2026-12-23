import { auth } from '../copy/auth';

const { refused } = auth.gate;

/**
 * What to tell the creator when the welcome credits were not added. `message`: the server's own
 * sentence for a refusal (never a server error's text), shown for an email already in use.
 */
export function emailGateRefusalMessage(code: string, cause: string | null, message?: string): string {
  if (code === 'EMAIL_IN_USE') return message || refused.emailInUse;
  if (code === 'EMAIL_DISPOSABLE') return refused.disposable;
  if (code === 'WELCOME_LIMIT_NETWORK') return refused.network;
  if (code === 'EMAIL_NOT_VERIFIED') {
    if (cause === 'web3_no_email') return refused.wallet;
    if (cause === 'verification_check_failed' || cause === 'user_not_found') return refused.cannotCheck;
    return refused.notVerified;
  }
  if (code === 'ACCOUNT_BANNED') return refused.banned;
  return refused.other;
}
