import { useCallback, useEffect, useReducer } from 'react';
import { useAccount, useDisconnect, useChainId, useSwitchChain, useSignMessage } from 'wagmi';
import web3AuthApi from '../api/web3authapi';
import { AuthenticationStep, User, AuthMethod } from '../types/auth';
import { useNavigate } from 'react-router-dom';
import { baseSepolia } from 'wagmi/chains';
import { createWalletAuthPayload } from '../utils/walletAuth';
import { STUDIO_SIGN_IN_PATH } from '../utils/studioAuth';

/**
 * A wallet sign-in on a sign-in page is finished by that page: AI Thumbnails'
 * (`/ai-thumbnails/auth/continue`: back to AI Thumbnails, a new account without
 * the onboarding) and base.tube's (back to the page the person came from).
 * Anywhere else it is routed here.
 */
function onSignInPage(): boolean {
  if (typeof window === 'undefined') return false;
  const { pathname } = window.location;
  return [STUDIO_SIGN_IN_PATH, '/sign-in'].some((page) => pathname === page || pathname.startsWith(`${page}/`));
}

interface AuthState {
  step: AuthenticationStep;
  error: Error | null;
  isAuthenticated: boolean;
  user: User | null;
  /**
   * A stored wallet session is being restored (it is read after the first
   * render). Until it resolves, the account is still loading: callers must not
   * treat the visitor as signed out.
   */
  isRestoring: boolean;
}

type AuthAction =
  | { type: 'SET_STEP'; payload: AuthenticationStep }
  | { type: 'SET_ERROR'; payload: Error }
  | { type: 'SET_AUTHENTICATED'; payload: { user: User } }
  | { type: 'RESTORE_DONE' }
  | { type: 'RESET' };

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'SET_STEP':
      return { ...state, step: action.payload, error: null };
    case 'SET_ERROR':
      return { ...state, error: action.payload, step: AuthenticationStep.ERROR };
    case 'SET_AUTHENTICATED':
      return {
        ...state,
        isAuthenticated: true,
        user: action.payload.user,
        step: AuthenticationStep.COMPLETED,
        isRestoring: false,
      };
    case 'RESTORE_DONE':
      return state.isRestoring ? { ...state, isRestoring: false } : state;
    case 'RESET':
      return {
        step: AuthenticationStep.IDLE,
        error: null,
        isAuthenticated: false,
        user: null,
        isRestoring: false,
      };
    default:
      return state;
  }
}

function hasStoredWeb3Session(): boolean {
  try {
    return (
      localStorage.getItem('auth_method') === AuthMethod.WEB3 &&
      Boolean(localStorage.getItem('auth_user'))
    );
  } catch {
    return false;
  }
}

export function useWeb3Auth({ isClerkAuthenticated = false, isClerkPending = false }: {
  isClerkAuthenticated?: boolean;
  isClerkPending?: boolean;
} = {}) {
  const [state, dispatch] = useReducer(authReducer, undefined, () => ({
    step: AuthenticationStep.IDLE,
    error: null,
    isAuthenticated: false,
    user: null,
    isRestoring: hasStoredWeb3Session(),
  }));

  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { switchChain } = useSwitchChain();
  const { disconnect: wagmiDisconnect } = useDisconnect();
  const { signMessageAsync } = useSignMessage();
  const navigate = useNavigate();

  /**
   * On mount, restore any user data + auth_method === "web3".
   * 
   * NOTE: If your server sets JWT cookies, you don't *have* to store a token locally;
   * you just need to know the user is "authenticated" so your UI can reflect that.
   */
  useEffect(() => {
    const userStr = localStorage.getItem('auth_user');
    const method = localStorage.getItem('auth_method');
    
    if (userStr && method === AuthMethod.WEB3) {
      try {
        const user = JSON.parse(userStr) as User;
        dispatch({
          type: 'SET_AUTHENTICATED',
          payload: { user }
        });
      } catch (error) {
        console.error('Failed to restore auth state:', error);
        localStorage.removeItem('auth_user');
        localStorage.removeItem('auth_method');
      }
    }
    dispatch({ type: 'RESTORE_DONE' });
  }, []);

  /**
   * Helper function after a successful login or signup.
   * This sets localStorage, updates React state, and marks user as authenticated.
   * If the backend returns a token, you can store it here too (optional).
   */
  const handleAuthSuccess = useCallback(
    (auth: { user: User; token?: string }) => {
      try {
        console.log('Handling auth success:', auth);
        
        localStorage.setItem('auth_user', JSON.stringify(auth.user));
        localStorage.setItem('auth_method', AuthMethod.WEB3);

        // If the user already has a username, sync it to wallet_username
        if (auth.user.username) {
          console.log('Syncing existing username:', auth.user.username);
          localStorage.setItem('wallet_username', auth.user.username);
        }

        dispatch({ 
          type: 'SET_AUTHENTICATED', 
          payload: { user: auth.user } 
        });
      } catch (error) {
        console.warn('Failed to store user data:', error);
        dispatch({ 
          type: 'SET_AUTHENTICATED', 
          payload: { user: auth.user } 
        });
      }
    },
    []
  );

  /**
   * connect() is called when the user chooses to log in with their wallet.
   * It checks if the user is on the right network, then attempts to log in or sign up.
   */
  const connect = useCallback(async () => {
    try {
      dispatch({ type: 'SET_STEP', payload: AuthenticationStep.CONNECTING_WALLET });
      
      if (!isConnected || !address) return;

      if (chainId !== baseSepolia.id) {
        await switchChain({ chainId: baseSepolia.id });
      }

      dispatch({ type: 'SET_STEP', payload: AuthenticationStep.REQUESTING_SIGNATURE });

      try {
        const isOnSuccessPage = typeof window !== 'undefined' && window.location.pathname.startsWith('/pay/success');
        const { walletAddress, signature } = await createWalletAuthPayload(
          address,
          (message) => signMessageAsync({
            account: address as `0x${string}`,
            message,
          })
        );
        const auth = await web3AuthApi.login(walletAddress, signature);
        handleAuthSuccess(auth);

        if (!isOnSuccessPage && !onSignInPage()) {
          navigate(
            auth.user.onboarding_status === 'PENDING' ? '/onboarding/web3' : '/',
            { replace: true }
          );
        }
        return auth;
      } catch (error: any) {
        // If user not found, handle signup flow
        const status = error?.response?.status;
        const code = (error as any)?.code;
        const msg = (error as any)?.message || '';
        if (status === 404 || code === 'NOT_FOUND' || msg.includes('User not found') || msg.includes('Wallet not found')) {
          dispatch({ type: 'SET_STEP', payload: AuthenticationStep.CREATING_ACCOUNT });

          const { walletAddress, signature } = await createWalletAuthPayload(
            address,
            (message) => signMessageAsync({
              account: address as `0x${string}`,
              message,
            })
          );
          const authData = await web3AuthApi.signup(walletAddress, signature);
          handleAuthSuccess(authData);
          const isOnSuccessPage = typeof window !== 'undefined' && window.location.pathname.startsWith('/pay/success');
          if (!isOnSuccessPage && !onSignInPage()) {
            navigate('/onboarding/web3', { replace: true });
          }
          return authData;
        }
        
        throw error; // Re-throw non-404 errors
      }
    } catch (error) {
      console.error('Authentication error:', error);
      dispatch({ type: 'SET_ERROR', payload: error as Error });
      throw error;
    }
  }, [address, isConnected, chainId, switchChain, signMessageAsync, handleAuthSuccess, navigate]);

  // Auto-attempt connect after wallet connects to OnchainKit/wagmi
  const attemptedOnceRef = ((): { current: boolean } => {
    // simple local ref without importing useRef twice
    if (!(window as any).__web3AttemptRef) (window as any).__web3AttemptRef = { current: false };
    return (window as any).__web3AttemptRef;
  })();

  useEffect(() => {
    // Stored wallet state may restore before Clerk's script finishes. Do not sign
    // or consume a linking intent until both identities have been resolved.
    if (isClerkPending || state.isRestoring) return;
    // Skip auto-connect if user is already authenticated via Clerk
    // This prevents creating duplicate accounts when Clerk users connect a wallet
    const authMethod = localStorage.getItem('auth_method');
    const isClerkUser = authMethod === 'clerk';

    // Also check for Clerk session token as a fallback.
    // Clerk stores multiple auth/session keys in localStorage under the '__clerk' prefix
    // (key names vary by Clerk version; don't rely on a specific substring like 'session').
    const hasClerkSession = Object.keys(localStorage).some((key) => key.startsWith('__clerk'));

    // Check wallet connection intent from session storage
    // Intent is set before opening wallet modal to indicate purpose
    const walletIntent = sessionStorage.getItem('wallet_connect_intent');
    const isLinkingIntent = walletIntent === 'link' || walletIntent === 'transaction';

    // Skip auto-connect if:
    // 1. User is Clerk-authenticated (auth_method or session token)
    // 2. Intent is to link wallet (not sign in)
    if (isClerkAuthenticated || isClerkUser || hasClerkSession || isLinkingIntent) {
      console.log('[useWeb3Auth] Skipping auto-connect:', {
        isClerkUser,
        hasClerkSession,
        walletIntent,
        reason: 'User should use linkWallet instead'
      });
      // Clear the intent after checking (single use)
      if (walletIntent) {
        sessionStorage.removeItem('wallet_connect_intent');
      }
      return;
    }

    if (isConnected && address && !state.isAuthenticated && !attemptedOnceRef.current) {
      attemptedOnceRef.current = true;
      // fire and forget; connect() handles redirects
      void connect().catch(() => {
        // allow retry on error
        attemptedOnceRef.current = false;
      });
    }
  }, [isConnected, address, state.isAuthenticated, connect, attemptedOnceRef, isClerkAuthenticated, isClerkPending, state.isRestoring]);

  /**
   * disconnect() logs the user out in the backend
   * and clears localStorage / React state in the frontend.
   */
  const disconnect = useCallback(async () => {
    try {
      localStorage.removeItem('auth_user');
      localStorage.removeItem('auth_method');
      // If you stored a token, remove it:
      // localStorage.removeItem('web3_token');

      await web3AuthApi.logout();
      if (typeof wagmiDisconnect === 'function') {
        await wagmiDisconnect();
      }
    } catch (error) {
      console.warn('Failed to cleanup auth state', error);
    }
    dispatch({ type: 'RESET' });
    // allow auto-attempt in future
    try { (window as any).__web3AttemptRef && ((window as any).__web3AttemptRef.current = false); } catch {}
  }, [wagmiDisconnect]);

  // Optional debug
  useEffect(() => {
    console.log('Connection status:', {
      address,
      isConnected,
      isAuthenticated: state.isAuthenticated,
      step: state.step
    });
  }, [isConnected, address, state.isAuthenticated, state.step]);

  // Add this effect to handle unauthorized events
  useEffect(() => {
    const handleUnauthorized = () => {
      console.log('Unauthorized event received, resetting auth state');
      dispatch({ type: 'RESET' });
      localStorage.removeItem('auth_user');
      localStorage.removeItem('auth_method');
      try { (window as any).__web3AttemptRef && ((window as any).__web3AttemptRef.current = false); } catch {}
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, []);

  // Add this function
  const setUser = useCallback((user: User | null) => {
    if (user) {
      dispatch({ 
        type: 'SET_AUTHENTICATED', 
        payload: { user } 
      });
      // Update localStorage
      localStorage.setItem('auth_user', JSON.stringify(user));
    } else {
      dispatch({ type: 'RESET' });
      // Clear localStorage
      localStorage.removeItem('auth_user');
      localStorage.removeItem('auth_method');
    }
  }, []);

  return {
    ...state,
    setUser,  // Add this
    connect,
    disconnect,
    isConnected,
    address
  };
}
