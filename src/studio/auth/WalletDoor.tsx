import React, { useEffect, useRef } from 'react';
import { Wallet } from 'lucide-react';
import ConnectWalletButton from '../../components/common/WalletWrapper/ConnectWalletButton';
import { auth } from '../copy/auth';
import { ButtonLink } from '../ui';
import { OrLine } from './OrLine';

/** The second way in, under the first. It leaves once the email is given (auth.css). */
const Door = React.forwardRef<HTMLDivElement, { children: React.ReactNode }>(function Door({ children }, ref) {
  return (
    <div ref={ref} className="st-auth-wallet">
      <div className="my-5"><OrLine /></div>
      {children}
    </div>
  );
});

/** The window that lists the wallets comes from a library: this gives it a name, the focus, and the way back. */
function useWalletWindow(door: React.RefObject<HTMLDivElement>) {
  useEffect(() => {
    const node = door.current;
    if (!node || typeof MutationObserver === 'undefined') return;
    let open = false;
    const observer = new MutationObserver(() => {
      const list = node.querySelector<HTMLElement>('[role="dialog"]');
      if (list && !open) {
        list.setAttribute('aria-label', auth.walletWindow);
        list.querySelector<HTMLElement>('button')?.focus();
      } else if (!list && open && document.activeElement === document.body) node.querySelector<HTMLElement>('.st-wallet-button')?.focus();
      open = Boolean(list);
    });
    observer.observe(node, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [door]);
}

/** `asked`: the person chose the wallet before coming here, so it has the focus. `children`: what to know first. */
export function WalletSignIn({ asked, children }: { asked: boolean; children?: React.ReactNode }) {
  const door = useRef<HTMLDivElement>(null);
  useWalletWindow(door);
  useEffect(() => {
    if (!asked) return;
    door.current?.scrollIntoView?.({ block: 'center' });
    door.current?.querySelector('button')?.focus({ preventScroll: true });
  }, [asked]);
  return (
    <Door ref={door}>
      <ConnectWalletButton customText={auth.wallet} className="st-wallet-button" />
      {children}
    </Door>
  );
}

/** From the sign-up: wallets connect on the sign-in page, where a new one also gets its account. */
export const WalletSignUp = ({ to, from }: { to: string; /** The page they go back to. */ from?: string | null }) => (
  <Door>
    <ButtonLink to={to} state={{ wallet: true, from }} block className="h-10 coarse:h-11">
      <Wallet aria-hidden="true" className="opacity-70" />{auth.walletInstead}
    </ButtonLink>
  </Door>
);
