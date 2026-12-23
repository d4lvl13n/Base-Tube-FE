import React, { useEffect } from 'react';
import { WagmiContext } from 'wagmi';
import { RainbowKitProvider } from '@rainbow-me/rainbowkit';
import { OnchainKitProvider } from '@coinbase/onchainkit';
import { baseSepolia } from 'wagmi/chains';
import { config } from '../../config/wagmi';
import { useAuth } from '../AuthContext';
import { walletLook } from '../../studio/auth/walletLook';
// Not the library's own file: that one overrides the layout of the whole app (scripts/wallet-css.mjs).
import './onchainkit.css';
import '@rainbow-me/rainbowkit/styles.css';

const look = walletLook();

/** Only wallet routes/controls mount these providers. The app itself is never replaced. */
export default function WalletProviders({ children }: { children: React.ReactNode }) {
  const { enableWallet } = useAuth();
  useEffect(() => { enableWallet(); }, [enableWallet]);
  const apiKey = process.env.REACT_APP_ONCHAINKIT_API_KEY;
  if (!apiKey) throw new Error('Missing OnchainKit API Key');
  // WalletAuthRuntime owns reconnection. These controls subscribe to the same store.
  return <WagmiContext.Provider value={config}>
    <OnchainKitProvider apiKey={apiKey} chain={baseSepolia} config={{
      appearance: { name: 'Base.Tube', logo: '/assets/basetubelogo.png', mode: 'dark', theme: 'hacker' },
      wallet: { display: 'modal', termsUrl: 'https://base.tube/terms', privacyUrl: 'https://base.tube/privacy' },
    }}><RainbowKitProvider modalSize="compact" theme={look}>{children}</RainbowKitProvider></OnchainKitProvider>
  </WagmiContext.Provider>;
}
