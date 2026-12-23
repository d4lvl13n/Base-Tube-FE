import React from 'react';
import { ChevronRight, Mail, Wallet } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { shell } from '../../../../studio/copy/shell';
import { startStudioAuth, STUDIO_SIGN_IN_PATH } from '../../../../utils/studioAuth';

/**
 * The AI Thumbnails sign-in choices (menu, landing page and the pages that need an
 * account): AI Thumbnails' own sign-in page, by email (Google, Discord) or with a
 * wallet. Each remembers this page to come back to (utils/studioAuth).
 */
export default function AIThumbnailsSignInOptions() {
  const location = useLocation();
  const from = location.pathname + location.search;
  return (
    <ul>
      {([
        { key: 'email', label: shell.signInWith.email, Icon: Mail, wallet: false },
        { key: 'wallet', label: shell.signInWith.wallet, Icon: Wallet, wallet: true },
      ] as const).map(({ key, label, Icon, wallet }) => (
        <li key={key}>
          <Link
            to={STUDIO_SIGN_IN_PATH}
            state={wallet ? { wallet: true } : undefined}
            onClick={() => startStudioAuth('sign-in', from)}
            className="flex h-10 items-center gap-3 rounded-lg px-2.5 text-ui font-medium text-st-fg transition-colors duration-150 hover:bg-st-fill-hover coarse:h-11"
          >
            <Icon aria-hidden="true" className="size-4 text-st-fg-3" />
            <span className="flex-1 text-left">{label}</span>
            <ChevronRight aria-hidden="true" className="size-4 text-st-fg-3" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
