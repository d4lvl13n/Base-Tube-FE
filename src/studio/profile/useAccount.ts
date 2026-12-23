import { useUser } from '@clerk/clerk-react';
import { AuthMethod } from '../../types/auth';

/** True for an account opened with an email or Google; false for one opened with a wallet. */
export function useSignedInByEmail(): boolean {
  const { isSignedIn } = useUser();
  return Boolean(isSignedIn) && localStorage.getItem('auth_method') !== AuthMethod.WEB3;
}
