import { useAuth as useClerkAuth } from '@clerk/clerk-react';
import { useAuth as useWalletAuth } from '../../../contexts/AuthContext';
import { useAccess } from '../../../hooks/useOnchainPass';
import { usePurchasedPasses } from '../../../hooks/usePass';
import type { Pass } from '../../../types/pass';

/** Whether the person can already watch this pass. `checking` while it is not known yet. */
export function useOwnedPass(pass: Pass | undefined): { owned: boolean; checking: boolean } {
  const { isSignedIn } = useClerkAuth();
  const { isAuthenticated } = useWalletAuth();
  const signedIn = Boolean(isSignedIn || isAuthenticated);
  const published = pass?.publish_status === 'published';
  const { data: mine, isLoading: listLoading } = usePurchasedPasses(signedIn);
  const { data: access, isLoading: accessLoading } = useAccess(pass?.id, { enabled: signedIn && Boolean(pass?.id) && published });
  const owned = signedIn && published && (pass?.has_access === true || Boolean(mine?.some(({ id }) => id === pass?.id)) || Boolean(access?.data?.hasAccess));
  return { owned, checking: signedIn && !owned && (listLoading || accessLoading) };
}
