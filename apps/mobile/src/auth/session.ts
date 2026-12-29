import { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '@clerk/clerk-expo';
import { reopenAccountRestriction, useAccountStatus } from '../lib/accountStatus';

export const SIGN_IN = '/(auth)/sign-in' as const;
export const SIGN_UP = '/(auth)/sign-up' as const;

/** Anyone can watch. What needs an account asks for it at that moment. */
export function useMember(): boolean {
  return Boolean(useAuth().isSignedIn);
}

/**
 * Runs what a member can do, or opens the sign-in. Signing in brings the person back to the same
 * page. A suspended account gets the page that explains it, not a form that would be refused.
 */
export function useWhenSignedIn() {
  const member = useMember();
  const router = useRouter();
  const { restriction } = useAccountStatus();
  return useCallback((run: () => void) => {
    if (!member) router.push(SIGN_IN);
    else if (restriction) reopenAccountRestriction();
    else run();
  }, [member, restriction, router]);
}
