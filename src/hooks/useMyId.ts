import { useUser } from '@clerk/clerk-react';
import { useAuth } from '../contexts/AuthContext';
import { AuthMethod } from '../types/auth';

/** The number the server knows the person by, signed in by email or with a wallet. Null for a visitor. */
export function useMyId(): string | null {
  const { user: byEmail } = useUser();
  const { user: byWallet, isAuthenticated } = useAuth();
  const wallet = isAuthenticated ? byWallet?.id ?? null : null;
  return localStorage.getItem('auth_method') === AuthMethod.WEB3 ? wallet : byEmail?.id ?? wallet;
}
