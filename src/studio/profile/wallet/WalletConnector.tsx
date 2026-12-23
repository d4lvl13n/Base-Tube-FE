import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useAccount } from 'wagmi';
import { useConnectModal } from '@rainbow-me/rainbowkit';
import { useLinkWallet } from '../../../hooks/useLinkWallet';
import { isWalletLinkedToOtherAccount } from '../../../utils/walletAuth';
import { profile } from '../../copy/profile';
import { Button, Notice, toast, Working } from '../../ui';
import type { ConnectWalletProps } from './ConnectWallet';

const text = profile.wallet;
const INTENT = 'wallet_connect_intent';

/** Why the wallet is not connected, in our words: the answer can hold a wallet's own text. */
function reasonOf(details: string): string {
  if (isWalletLinkedToOtherAccount(details)) return text.otherAccount;
  return /reject|denied|declin|cancel/i.test(details) ? text.refused : text.notConnected;
}

/**
 * Choose a wallet, sign a message: the account then owns that wallet. It starts by itself, because
 * the person has already pressed the button that brought it here.
 */
export default function WalletConnector({ label, variant, onConnected }: Omit<ConnectWalletProps, 'disabled'>) {
  const { address, status } = useAccount();
  const { openConnectModal, connectModalOpen } = useConnectModal();
  const { linkWallet, isLinking } = useLinkWallet();
  const [problem, setProblem] = useState<string>();
  // Pressed, and waiting for an address: signing follows by itself.
  const [wanted, setWanted] = useState(true);
  const linking = useRef(false);
  const opened = useRef(false);
  const seen = useRef(false);

  const link = useCallback(async (wallet: string) => {
    if (linking.current) return;
    linking.current = true;
    const answer = await linkWallet();
    linking.current = false;
    if (!answer.ok) return setProblem(reasonOf(answer.details ?? ''));
    toast.success(text.connected);
    onConnected?.(wallet);
  }, [linkWallet, onConnected]);

  useEffect(() => {
    if (!wanted) return;
    if (address) {
      opened.current = false;
      setWanted(false);
      void link(address);
    } else if (openConnectModal && status === 'disconnected' && !opened.current) {
      opened.current = true;
      seen.current = false;
      // Without this, a wallet that connects would sign in to an account of its own.
      sessionStorage.setItem(INTENT, 'link');
      openConnectModal();
    }
  }, [wanted, address, status, openConnectModal, link]);

  // The window was closed without a wallet: the button can be pressed again.
  useEffect(() => {
    if (connectModalOpen) seen.current = true;
    else if (seen.current && wanted && status === 'disconnected') {
      opened.current = false;
      seen.current = false;
      sessionStorage.removeItem(INTENT);
      setWanted(false);
    }
  }, [connectModalOpen, wanted, status]);

  return (
    <div className="space-y-3">
      {problem && <Notice tone="danger">{problem}</Notice>}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button variant={variant} loading={wanted || isLinking} onClick={() => { setProblem(undefined); setWanted(true); }}>{label}</Button>
        {isLinking && <Working className="text-ui-sm">{text.sign}</Working>}
      </div>
    </div>
  );
}
