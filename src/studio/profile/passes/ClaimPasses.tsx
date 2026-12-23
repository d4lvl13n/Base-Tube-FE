import React, { useState } from 'react';
import { useClaimPurchases, usePendingPurchases } from '../../../hooks/usePendingPurchases';
import { useWallet } from '../../../hooks/useWallet';
import { profile } from '../../copy/profile';
import { Button, InfoTip, LoadError, Notice, Panel, Skeleton, toast } from '../../ui';
import { ConnectWallet } from '../wallet/ConnectWallet';
import { claimReason } from './claimReason';

const text = profile.claim;
const short = (address: string) => `${address.slice(0, 6)}…${address.slice(-4)}`;

/** Passes paid by card, waiting to go to the person's wallet. Nothing is drawn when there are none. */
export function ClaimPasses() {
  const pending = usePendingPurchases();
  const wallet = useWallet();
  const claim = useClaimPurchases();
  // The one connected here a moment ago, before the one the account had.
  const [chosen, setChosen] = useState<string>();
  const purchases = pending.data?.data?.purchases ?? [];

  if (pending.isError && !pending.data) return <LoadError className="mb-8" retrying={pending.isFetching} onRetry={() => void pending.refetch()}>{text.failed}</LoadError>;
  if (!purchases.length) return null;

  const address = chosen ?? wallet.data?.walletAddress;
  const refused = claim.data?.filter(({ claimed, purchase }) => !claimed && purchases.some(({ id }) => id === purchase.id)) ?? [];
  const run = async (walletAddress: string) => {
    const results = await claim.mutateAsync({ purchases, walletAddress });
    const done = results.filter(({ claimed }) => claimed).length;
    if (done) toast.success(text.done(done));
  };

  return (
    <Panel className="mb-10" title={<span className="flex items-center gap-1.5">{text.title}<InfoTip label={text.title}>{text.info}</InfoTip></span>} bodyClassName="space-y-4 pt-3">
      <ul className="space-y-1 text-ui text-st-fg">
        {purchases.map(({ id, pass }) => <li key={id} className="truncate">{pass.title}</li>)}
      </ul>
      {refused.map(({ purchase, error }) => <Notice key={purchase.id} tone="danger">{text.problem(purchase.pass.title, claimReason(error))}</Notice>)}
      {address ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <Button variant="solid" loading={claim.isPending} onClick={() => void run(address)}>{text.action(purchases.length)}</Button>
          {refused.length > 0 && !claim.isPending && <ConnectWallet label={text.another} onConnected={setChosen} />}
          <p className="text-ui-sm text-st-fg-2">{text.to} <span title={address} className="font-mono">{short(address)}</span></p>
        </div>
      ) : wallet.isPending ? <Skeleton className="h-9 w-32 rounded-lg coarse:h-11" />
        : wallet.isError ? <LoadError retrying={wallet.isFetching} onRetry={() => void wallet.refetch()}>{profile.wallet.failed}</LoadError>
          : <ConnectWallet label={text.connect} variant="solid" onConnected={setChosen} />}
    </Panel>
  );
}
