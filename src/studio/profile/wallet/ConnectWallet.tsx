import React, { lazy, Suspense, useMemo, useState } from 'react';
import { WalletFeature } from '../../../contexts/wallet/WalletFeature';
import { profile } from '../../copy/profile';
import { Button, LoadError, type ButtonVariant } from '../../ui';

export interface ConnectWalletProps {
  label: string;
  variant?: ButtonVariant;
  disabled?: boolean;
  /** Called with the address once the wallet belongs to the account. */
  onConnected?: (address: string) => void;
}

/** Connects a wallet to the account. What talks to wallets is heavy: it is loaded when the button is pressed. */
export function ConnectWallet({ disabled, ...props }: ConnectWalletProps) {
  const { label, variant } = props;
  const [asked, setAsked] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // A file that did not arrive is asked for again: `lazy` would remember the failure.
  const Connector = useMemo(() => lazy(() => import('./WalletConnector')), [attempt]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!asked) return <Button variant={variant} disabled={disabled} onClick={() => setAsked(true)}>{label}</Button>;
  const loading = <Button variant={variant} loading>{label}</Button>;
  return (
    <WalletFeature
      fallback={loading}
      failed={(retry) => <LoadError onRetry={retry}>{profile.wallet.notReady}</LoadError>}
      onRetry={() => setAttempt((count) => count + 1)}
    >
      <Suspense fallback={loading}><Connector {...props} /></Suspense>
    </WalletFeature>
  );
}
