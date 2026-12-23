import React, { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { confirmSignup } from '../../api/toolFunnel';
import { noteStudioWelcomeCredits, noteStudioWelcomeDeferred } from '../../utils/studioWelcome';
import { useStudioAccountState } from '../../hooks/useStudioAccount';
import { invalidateStudioBalance, notifyStudioUsageChanged } from '../../hooks/useStudioBalance';
import { useWelcomeOffer } from '../../hooks/useWelcomeOffer';
import {
  isAuthRoute,
  isEmailGateRetryable,
  loadEmailGate,
  observeStudioFunnelAccount,
  saveEmailGate,
  subscribeEmailGate,
} from '../../utils/studioFunnel';
import { forgetStudioFunnelForAccountChange, retryEmailGateConfirm, startEmailGateConfirm } from '../../utils/studioFunnelRunner';

// Drawn with the Studio's components: they stay out of the first load of every other page.
const loadEmailGateWindow = () => import('../../studio/auth/EmailGate').then(({ EmailGate }) => ({ default: EmailGate }));
const EmailGateWindow = lazy(loadEmailGateWindow);
const WelcomeReminder = lazy(() => import('../../studio/auth/WelcomeReminder'));

/**
 * Mounted once above the routes (spec §17.3.4–5), so nothing here is lost when
 * the visitor's create page is replaced by the signed-in one or when Clerk
 * reloads the page. It shows the account gate, and on every sign-in (the gate's
 * in-place sign-up or sign-in, the AI Thumbnails sign-in and sign-up pages,
 * base.tube's own pages, wallet), for a sign-up or sign-in started from the
 * gate or a sign-up on the AI Thumbnails sign-up page (armed by
 * /ai-thumbnails/auth/continue), calls POST /tool/email-capture/confirm with
 * that consent box, once.
 */
export default function StudioFunnelBridge() {
  const { account, resolved } = useStudioAccountState();
  const signedIn = account !== 'anonymous';
  const client = useQueryClient();
  const { pathname } = useLocation();
  const gate = useSyncExternalStore(subscribeEmailGate, loadEmailGate);
  const awaitingSignIn = gate?.phase === 'awaiting_sign_in';
  const onAuthScreen = isAuthRoute(pathname);
  const offer = useWelcomeOffer();

  // Fetched ahead for a visitor in the Studio, so the window opens at once. Kept once shown: it
  // draws its own way out after the record is gone.
  const mayNeedGate = resolved && !signedIn && pathname.startsWith('/ai-thumbnails');
  useEffect(() => { if (mayNeedGate) loadEmailGateWindow().catch(() => undefined); }, [mayNeedGate]);
  const gateShown = useRef(false);
  if (gate) gateShown.current = true;

  // Signed out or another account: nothing the previous visitor left may reach
  // this one (runs before the confirm effect below).
  const observed = useRef<string | null>(null);
  useEffect(() => {
    if (!resolved || observed.current === account) return;
    observed.current = account;
    const change = observeStudioFunnelAccount(account);
    if (change === 'signed-out' || change === 'switched') forgetStudioFunnelForAccountChange();
  }, [resolved, account]);

  const onGranted = () => {
    void invalidateStudioBalance(client, account);
    notifyStudioUsageChanged();
  };
  useEffect(() => {
    if (!signedIn) return;
    // Signed in elsewhere while the gate only showed its offer: there is nothing to confirm.
    if (loadEmailGate()?.phase === 'form') saveEmailGate(null);
    // Also when a confirmation is armed after the sign-in (the continue screen).
    void startEmailGateConfirm(account, {
      onGranted: () => {
        void invalidateStudioBalance(client, account);
        notifyStudioUsageChanged();
      },
    });
  }, [signedIn, account, client, awaitingSignIn]);

  // Recovery for OAuth redirects without tab storage and accounts coming from
  // the main site. Never replace a pending consent decision or claim a referral.
  const recovered = useRef<string | null>(null);
  useEffect(() => {
    if (!signedIn) { recovered.current = null; return; }
    if (!resolved || !account.startsWith('clerk:') || onAuthScreen || !pathname.startsWith('/ai-thumbnails')) return;
    if (gate || loadEmailGate()) { recovered.current = account; return; }
    if (!offer.validDays || !offer.credits || recovered.current === account) return;
    recovered.current = account;
    void confirmSignup({ grantOnly: true }).then(result => {
      if (observed.current !== account) return;
      if (result.granted) noteStudioWelcomeCredits(account, result.signupCredits);
      if (result.deferred && result.grantOn) noteStudioWelcomeDeferred(account, result.grantOn);
      if (result.granted || result.alreadyGranted) void invalidateStudioBalance(client, account);
    }).catch(() => {
      // Retry on a subsequent visit. The normal sign-up gate keeps its own retry UI.
      if (recovered.current === account) recovered.current = null;
    });
  }, [resolved, signedIn, account, client, gate, onAuthScreen, pathname, offer.validDays, offer.credits]);

  const retryConfirm = () => {
    void retryEmailGateConfirm(account, { onGranted });
  };
  // A closed gate whose confirmation can still succeed: a small reminder in the
  // AI Thumbnails area until the credits are added, refused for good, or the
  // record expires (24 h). Dismiss hides it until the next page load. Only while
  // the welcome gift is on.
  const [creditsPromptDismissed, setCreditsPromptDismissed] = useState(false);
  const giftCredits = offer.credits;
  const creditsPrompt = giftCredits !== null && signedIn && !onAuthScreen && pathname.startsWith('/ai-thumbnails')
    && isEmailGateRetryable(gate) && !gate.open && (!gate.account || gate.account === account) && !creditsPromptDismissed;

  return <>
    {gateShown.current && (
      <Suspense fallback={null}><EmailGateWindow record={gate} signedIn={signedIn} hidden={onAuthScreen} onRetryConfirm={retryConfirm} /></Suspense>
    )}
    {creditsPrompt && giftCredits !== null && (
      <Suspense fallback={null}><WelcomeReminder credits={giftCredits} onClaim={retryConfirm} onDismiss={() => setCreditsPromptDismissed(true)} /></Suspense>
    )}
  </>;
}
