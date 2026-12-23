import React from 'react';
import { useWallet } from '../../../hooks/useWallet';
import { profile } from '../../copy/profile';
import { CopyField, InfoTip, LoadError, Skeleton } from '../../ui';
import { ConnectWallet } from './ConnectWallet';

const text = profile.wallet;

/** The wallet connected to the account, or the button that connects one. */
export function WalletSection({ className }: { className?: string }) {
  const { data: wallet, isPending, isFetching, refetch } = useWallet();
  return (
    <section aria-labelledby="profile-wallet" className={className}>
      <div className="mb-3 flex items-center gap-1.5">
        <h2 id="profile-wallet" className="text-title font-semibold text-st-fg">{text.title}</h2>
        <InfoTip label={text.title}>{text.info}</InfoTip>
      </div>
      {wallet ? <CopyField label={text.address} hideLabel value={wallet.walletAddress} mono />
        : wallet === null ? <ConnectWallet label={text.connect} />
          : isPending ? <Skeleton className="h-9 rounded-lg coarse:h-11" />
            : <LoadError retrying={isFetching} onRetry={() => void refetch()}>{text.failed}</LoadError>}
    </section>
  );
}
