import { useState } from 'react';
import { useLocation, type Location } from 'react-router-dom';

export const SIGN_IN = '/sign-in';
export const SIGN_UP = '/sign-up';
export const WELCOME = '/onboarding';
export const USERNAME = '/onboarding/web3';

const KEY = 'site_return_to';
/** The pages of the way in itself: nobody goes back to them. */
const WAY_IN = /^\/(sign-in|sign-up|signin|signup|sign-in-web3|onboarding)(\/|$)/;

/** What another page may hand over on the way to the sign-in. */
interface WayInState { from?: string | Partial<Location>; wallet?: boolean }

/** An address of this site to go back to, or null: another site is never followed. */
export function ownAddress(target: string | null | undefined): string | null {
  if (!target) return null;
  try {
    const { origin, pathname, search, hash } = new URL(target, window.location.origin);
    return origin === window.location.origin && !WAY_IN.test(pathname) ? pathname + search + hash : null;
  } catch {
    return null;
  }
}

/** The page asked for in the address (`redirect_url`), or by the page that needed an account. */
export function askedReturn({ search, state }: Pick<Location, 'search' | 'state'>): string | null {
  const from = (state as WayInState | null)?.from;
  return ownAddress(new URLSearchParams(search).get('redirect_url'))
    ?? ownAddress(typeof from === 'string' ? from : from?.pathname && `${from.pathname}${from.search ?? ''}${from.hash ?? ''}`);
}

export function savedReturn(): string | null {
  try { return ownAddress(sessionStorage.getItem(KEY)); } catch { return null; }
}

/** The way in is over: the next one starts with nothing kept. */
export function forgetReturn() {
  try { sessionStorage.removeItem(KEY); } catch { /* Nothing was kept. */ }
}

/**
 * Where a person goes once signed in: the page they came from. It is kept in this tab, because Google,
 * Discord and the later steps of the form each come back on an address of their own. The first
 * step decides: opened from nowhere, it forgets an older one.
 */
export function useReturnTo(): string | null {
  const location = useLocation();
  const [to] = useState(() => {
    const asked = askedReturn(location);
    const first = [SIGN_IN, SIGN_UP].includes(location.pathname.replace(/\/$/, ''));
    if (!asked) {
      if (!first || location.hash) return savedReturn();
      forgetReturn();
      return null;
    }
    try { sessionStorage.setItem(KEY, asked); } catch { /* A private window: this step still knows it. */ }
    return asked;
  });
  return to;
}

/** The sign-in, with the way back to this page. */
export const signInFrom = ({ pathname, search }: Pick<Location, 'pathname' | 'search'>): string =>
  (pathname === '/' && !search) || !ownAddress(pathname) ? SIGN_IN : `${SIGN_IN}?${new URLSearchParams({ redirect_url: pathname + search })}`;

/** The person asked for the wallet before coming here. */
export const walletAsked = ({ state }: Pick<Location, 'state'>): boolean => Boolean((state as WayInState | null)?.wallet);
