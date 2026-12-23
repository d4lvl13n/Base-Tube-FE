import React, { useEffect, useId, useSyncExternalStore } from 'react';
import { X } from 'lucide-react';
import { shell } from '../../../../studio/copy/shell';
import { ButtonLink, IconButton } from '../../../../studio/ui';
import { useStudioAccountState } from '../../../../hooks/useStudioAccount';
import { welcomeGrantWhen } from '../../../../hooks/useWelcomeOffer';
import {
  closeStudioWelcome,
  getStudioWelcomeVersion,
  openStudioWelcome,
  readStudioWelcome,
  subscribeStudioWelcome,
} from '../../../../utils/studioWelcome';

/**
 * The welcome of a new account that signed up from AI Thumbnails, in place of
 * base.tube's general onboarding: small, at the top of the page, never in the
 * way, shown once per account (utils/studioWelcome). `className` places it
 * (only rendered while the card is shown).
 */
export default function StudioWelcomeCard({ className = '' }: { className?: string }) {
  const { account, resolved, createdAt = null } = useStudioAccountState();
  useSyncExternalStore(subscribeStudioWelcome, getStudioWelcomeVersion);
  const signedIn = resolved && account !== 'anonymous';
  const titleId = useId();

  useEffect(() => {
    if (signedIn) openStudioWelcome(account, createdAt);
  }, [signedIn, account, createdAt]);

  const welcome = signedIn ? readStudioWelcome(account) : null;
  if (!welcome) return null;
  return (
    <div className={className}>
      <section aria-labelledby={titleId} className="mb-8 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl bg-st-raised py-3 pl-4 pr-2">
        <div className="min-w-0 flex-1 basis-56 text-ui-sm">
          <h2 id={titleId} className="font-medium text-st-fg">{shell.welcome.title}</h2>
          {welcome.credits !== null && <p className="mt-0.5 text-st-fg-2">{shell.welcome.credits(welcome.credits)}</p>}
          {welcome.arrivesOn !== null && <p className="mt-0.5 text-st-fg-2">{shell.welcome.arrives(welcomeGrantWhen(welcome.arrivesOn))}</p>}
        </div>
        <div className="flex items-center gap-1">
          <ButtonLink size="sm" to="/ai-thumbnails/settings/style">{shell.welcome.action}</ButtonLink>
          <IconButton size="sm" label={shell.welcome.close} tooltip={false} onClick={closeStudioWelcome}><X aria-hidden="true" /></IconButton>
        </div>
      </section>
    </div>
  );
}
