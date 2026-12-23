import { useAuth as useClerkAuth } from '@clerk/clerk-react';
import { useAuth as useWalletAuth } from '../../contexts/AuthContext';

/** Signed in by email or wallet, a visitor, or not known yet. */
export function useSession(): 'member' | 'visitor' | 'loading' {
  const { isSignedIn, isLoaded } = useClerkAuth();
  const { isAuthenticated, isRestoring } = useWalletAuth();
  if (isSignedIn || isAuthenticated) return 'member';
  // Signed out once both sign-ins are known, so an account never sees the visitor offer while loading.
  return isLoaded === true && !isRestoring ? 'visitor' : 'loading';
}
