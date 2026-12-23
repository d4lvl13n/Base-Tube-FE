import { useEffect, useRef, useState } from 'react';
import { useUser } from '@clerk/clerk-react';
import { useLocation } from 'react-router-dom';
import { useApplyReferralCode } from '../../../hooks/useProfileData';
import { clearPendingReferralCode, getPendingReferralCode, storePendingReferralCode } from '../../../utils/referralAttribution';

/** The invitation in the address (`ref`) is kept until the account exists. */
export function useReferralLink() {
  const { search } = useLocation();
  useEffect(() => { storePendingReferralCode(new URLSearchParams(search).get('ref')); }, [search]);
}

/** The server will never take this one: it is not sent again. */
const FINAL = /already applied|not found|self[- ]referral/i;
/** Nobody waits longer than this for an invitation: it goes on being sent behind the next page. */
const PATIENCE_MS = 4000;

/** Sends the invitation of a new account, once. True when the person can go on. */
export function usePendingReferral(): boolean {
  const { isLoaded, isSignedIn } = useUser();
  const { mutateAsync } = useApplyReferralCode();
  const [settled, setSettled] = useState(() => !getPendingReferralCode());
  const sent = useRef(false);
  useEffect(() => {
    const code = getPendingReferralCode();
    if (!code || sent.current || !isLoaded || !isSignedIn) return;
    sent.current = true;
    mutateAsync(code)
      .then(clearPendingReferralCode, (error: unknown) => { if (error instanceof Error && FINAL.test(error.message)) clearPendingReferralCode(); })
      .finally(() => setSettled(true));
  }, [isLoaded, isSignedIn, mutateAsync]);
  useEffect(() => {
    if (settled) return;
    const timer = window.setTimeout(() => setSettled(true), PATIENCE_MS);
    return () => window.clearTimeout(timer);
  }, [settled]);
  return settled;
}
