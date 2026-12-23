import React, { useEffect, useMemo, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useStudioAccountState } from '../../hooks/useStudioAccount';
import { rememberSiteRef } from '../../utils/analytics';
import { cleanStudioAuthUrl, readStudioAuthOrigin, startStudioAuth, STUDIO_AUTH_CONTINUE_PATH, touchStudioAuthOrigin, type StudioAuthIntent } from '../../utils/studioAuth';
import { draftFromLink, loadStudioDraft, planIntentFromLink, readPlanIntent, rememberPlanIntent, withoutPlanLink } from '../../utils/studioDraft';
import { noteStudioAuthStart } from '../../utils/studioWelcome';
import { STUDIO_HOME_PATH } from '../../components/pages/CTREngine/components/billing/StartOffer';

/**
 * What the sign-in and sign-up pages do before Clerk renders: a plan link from base.tube is
 * remembered and taken out of the address; then a visitor already signed in goes to the
 * continue screen; a foreign Clerk redirect in the URL is dropped (Clerk ranks it above its
 * props); the origin marker is kept up to date. `redirect` is rendered instead of the page.
 */
export function useAuthScreen(intent: StudioAuthIntent) {
  const location = useLocation();
  const { account, resolved } = useStudioAccountState();
  // On the first render, before anything else reads it: the continue screen (where a signed-in
  // visitor goes at once) opens this plan's checkout. The Studio is where the visitor goes if
  // the account already has a plan.
  useState(() => {
    rememberSiteRef(new URLSearchParams(location.search).get('site_ref'));
    // An idea from base.tube waits on the create page, after the checkout when there is one.
    const ideaPath = draftFromLink(location.search);
    const planIntent = planIntentFromLink(location.search);
    // Free links (including the old trial CTA) must clear any stale checkout intent.
    const params = new URLSearchParams(location.search);
    if (params.get('start') === 'free' || (params.has('trial') && params.get('trial') !== '0')) {
      startStudioAuth(intent, ideaPath ?? '/ai-thumbnails/generate');
      return;
    }
    if (!planIntent && !ideaPath) return;
    startStudioAuth(intent, ideaPath ?? STUDIO_HOME_PATH);
    if (planIntent) rememberPlanIntent(planIntent);
  });
  const planLinkSearch = withoutPlanLink(location.search);
  // A Clerk session that appears while the page is open is Clerk's own sign-in finishing: Clerk
  // goes to the continue screen itself. A wallet sign-in on the sign-in page is finished here.
  const [clerkAtMount] = useState(() => account.startsWith('clerk:'));
  const signedIn = resolved && (account.startsWith('web3:') || (clerkAtMount && account.startsWith('clerk:')));
  const cleaned = cleanStudioAuthUrl(location.search, location.hash);
  const ready = planLinkSearch === null && !signedIn && !cleaned;
  useEffect(() => {
    if (!ready) return;
    touchStudioAuthOrigin(intent);
    noteStudioAuthStart();
  }, [ready, intent]);
  const redirect = planLinkSearch !== null
    ? <Navigate to={{ pathname: location.pathname, search: planLinkSearch, hash: location.hash }} replace />
    : signedIn
      ? <Navigate to={STUDIO_AUTH_CONTINUE_PATH} replace />
      : cleaned
        ? <Navigate to={{ pathname: location.pathname, search: cleaned.search, hash: cleaned.hash }} replace />
        : null;
  return { redirect, location };
}

/** The paid plan chosen before coming here (its checkout opens right after), or null. Old trial links use the free path. */
export function usePaidPlan() {
  const [plan] = useState(() => {
    const saved = readPlanIntent();
    return saved?.trial ? null : saved;
  });
  return plan;
}

/** The idea this sign-up returns to (a base.tube link or the create page's draft), or null. */
export function useSavedIdea(): string | null {
  const { search } = useLocation();
  // Read again when the page cleans its address (the draft is saved on the first render).
  return useMemo(() => {
    const destination = readStudioAuthOrigin()?.destination ?? '';
    const id = new URLSearchParams(destination.split('?')[1] ?? '').get('draft');
    if (!destination.startsWith('/ai-thumbnails/generate') || !id) return null;
    return loadStudioDraft(id)?.draft.videoTitle.trim() || null;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);
}
