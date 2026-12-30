import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';
import { useRouter } from 'expo-router';
import { useClerk, useSignInWithApple, useSSO } from '@clerk/clerk-expo';
import { authMessage } from './errors';
import { useFinish } from './finish';

// The window of Google closes by itself when it comes back to the app.
WebBrowser.maybeCompleteAuthSession();

// Where Google comes back to. Clerk refuses any address that is not on its list for Base.Tube, and this one is,
// exactly as written: a path after it (`basetube:///(app)`) is refused before Google even opens.
const RETURN_TO = 'basetube://';

interface Settings { userSettings?: { social?: Record<string, { enabled?: boolean } | undefined> } }

/**
 * Apple is offered on an iPhone when this version was built with Apple's permission (`usesAppleSignIn`
 * in app.json) and Apple is switched on for the accounts of Base.Tube, in Clerk.
 */
export function useAppleOffered(): boolean {
  const { __unstable__environment: environment } = useClerk() as unknown as { __unstable__environment?: Settings };
  return Platform.OS === 'ios' && Constants.expoConfig?.ios?.usesAppleSignIn === true && Boolean(environment?.userSettings?.social?.oauth_apple?.enabled);
}

/** Sign in, or create the account, with Google or Apple. */
export function useSocial() {
  const router = useRouter();
  const finish = useFinish();
  const { startSSOFlow } = useSSO();
  const { startAppleAuthenticationFlow } = useSignInWithApple();
  const [busy, setBusy] = useState<'google' | 'apple' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    void WebBrowser.warmUpAsync();
    return () => { void WebBrowser.coolDownAsync(); };
  }, []);

  const start = useCallback(async (kind: 'google' | 'apple') => {
    setError(null);
    setBusy(kind);
    try {
      const google = kind === 'google' ? await startSSOFlow({ strategy: 'oauth_google', redirectUrl: RETURN_TO }) : null;
      // A closed window answers with whatever sign-up was left unfinished before.
      if (google && google.authSessionResult?.type !== 'success') return;
      const { createdSessionId, setActive, signUp } = google ?? await startAppleAuthenticationFlow();
      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
        // An account that was just created has no name yet.
        if (signUp?.createdSessionId === createdSessionId && !signUp.username) router.replace('/(auth)/username');
        else finish();
      } else if (signUp?.status === 'missing_requirements' && signUp.missingFields.includes('username') && !signUp.unverifiedFields.length) {
        router.replace('/(auth)/username');
      } else {
        // One more step is asked that this version cannot show: a second factor, for example.
        setError(authMessage(null));
      }
    } catch (reason) {
      setError(authMessage(reason));
    } finally {
      setBusy(null);
    }
  }, [finish, router, startAppleAuthenticationFlow, startSSOFlow]);

  return { start, busy, error };
}
