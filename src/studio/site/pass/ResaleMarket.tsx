import React, { useLayoutEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useConnectModal } from '@rainbow-me/rainbowkit';
import { useAccount, useConfig, useSwitchChain, useWalletClient } from 'wagmi';
import { getWalletClient } from 'wagmi/actions';
import { encodeFunctionData, formatUnits, parseUnits } from 'viem';
import api from '../../../api';
import { queryKeys } from '../../../utils/queryKeys';
import { pctText, resaleTermsOf, type PassResaleDto } from '../../../utils/passTerms';
import { useLinkWallet } from '../../../hooks/useLinkWallet';
import { useRequireAuth } from '../../../hooks/useRequireAuth';
import { useAuth } from '../../../contexts/AuthContext';
import { useAuth as useClerkAuth } from '@clerk/clerk-react';
import { pass as copy } from '../../copy/pass';
import { Button, Field, Input, Select } from '../../ui';

const words = copy.resale;

type Listing = { id: string; priceAtomic: string; mine: boolean; reserved: boolean; reservedByYou?: boolean };
type Market = {
  available: boolean;
  chainId?: number;
  lastSoldAtomic?: string | null;
  listings?: Listing[];
  keys?: { id: string; tokenId: string | null; state: string; listable: boolean }[];
};
type Order = {
  orderId: string;
  priceAtomic: string;
  chainId: number;
  buyerWallet: string;
  splitAddress: `0x${string}`;
  token: `0x${string}`;
  expiresAt: string;
};
type Pending = { orderId: string; hash: `0x${string}` };
const paymentAbi = [{
  name: 'transfer', type: 'function', stateMutability: 'nonpayable',
  inputs: [{ name: 'recipient', type: 'address' }, { name: 'amount', type: 'uint256' }],
  outputs: [{ name: 'success', type: 'bool' }],
}] as const;
const formatPrice = (amount: string) => `${formatUnits(BigInt(amount), 6)} USDC`;

function readPayment(key: string): Pending | null {
  try {
    const value = localStorage.getItem(key);
    if (!value) return null;
    const parsed = JSON.parse(value);
    return typeof parsed?.orderId === 'string' && /^[a-z0-9-]+$/i.test(parsed.orderId) &&
      typeof parsed.hash === 'string' && /^0x[0-9a-f]{64}$/i.test(parsed.hash) ? parsed : null;
  } catch {
    return null;
  }
}

type MarketProps = { passId: string; soldOut: boolean; /** The split written on the pass. */ resale?: PassResaleDto | null };

/** Buying a pass from someone who has one, or putting one's own on sale. */
export default function ResaleMarket({ available, ...props }: MarketProps & { available: boolean }) {
  return available ? <MarketSession {...props} /> : null;
}

function MarketSession(props: MarketProps) {
  const { address } = useAccount();
  const clerk = useClerkAuth();
  const { user } = useAuth();
  // Never reuse a previous account's checkout state, even for one render.
  const identity = [props.passId, clerk.userId, user?.id, address?.toLowerCase()].join(':');
  return <MarketCheckout key={identity} {...props} />;
}

function MarketCheckout({ passId, soldOut, resale }: MarketProps) {
  const { address } = useAccount();
  const clerk = useClerkAuth();
  const { isAuthenticated } = useAuth();
  const { openConnectModal } = useConnectModal();
  const config = useConfig();
  const { data: wallet } = useWalletClient();
  const { switchChainAsync } = useSwitchChain();
  const requireAuth = useRequireAuth();
  const { linkWallet } = useLinkWallet();
  const client = useQueryClient();
  const [price, setPrice] = useState('');
  const [keyId, setKeyId] = useState('');
  const [order, setOrder] = useState<Order | null>(null);
  const [pendingPayment, setPendingPayment] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const activeSession = useRef(false);
  useLayoutEffect(() => {
    activeSession.current = true;
    return () => { activeSession.current = false; };
  }, []);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const paymentKey = `base-tube-resale:${passId}:${address?.toLowerCase() ?? ''}`;
  const pending = pendingPayment ?? readPayment(paymentKey);
  const market = useQuery({
    queryKey: ['pass-market', passId, clerk.userId, isAuthenticated, address],
    queryFn: async () => (await api.get<Market>(`/api/v1/passes/${passId}/market`)).data,
    retry: false,
  });
  const data = market.data;
  if (!data?.available) return null;
  const terms = resaleTermsOf({ resale });
  const listings = data.listings ?? [];
  const keys = data.keys ?? [];
  const listable = keys.filter((key) => key.listable);
  const lowest = listings.find((listing) => !listing.reserved);
  if (!soldOut && !keys.length && !pending) return null;

  const run = async (action: () => Promise<void>, requiresWallet = true) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (!await requireAuth() || !activeSession.current) return;
      if (requiresWallet && !address) {
        sessionStorage.setItem('wallet_connect_intent', 'transaction');
        openConnectModal?.();
        return;
      }
      await action();
      if (activeSession.current) await market.refetch();
    } catch (failure) {
      const problem = failure as { response?: { data?: { message?: string; error?: string | { message?: string } } }; message?: string };
      const detail = problem.response?.data?.error;
      setError(problem.response?.data?.message ?? (typeof detail === 'string' ? detail : detail?.message) ?? problem.message ?? words.failures.unknown);
    } finally {
      running.current = false;
      setBusy(false);
    }
  };

  const confirm = async (payment: Pending) => {
    const answer = await api.post<{ status: string }>(`/api/v1/passes/market/orders/${payment.orderId}/confirm`, { txHash: payment.hash });
    if (['delivered', 'settled', 'refund_required', 'refunded'].includes(answer.data.status)) {
      setNotice(answer.data.status === 'refund_required'
        ? words.refundDue
        : answer.data.status === 'refunded' ? words.refunded : words.ready);
      if (answer.data.status !== 'refund_required') {
        setPendingPayment(null);
        try { localStorage.removeItem(paymentKey); } catch {}
        setOrder(null);
        await Promise.all([
          client.invalidateQueries({ queryKey: ['purchased-passes'] }),
          client.invalidateQueries({ queryKey: ['pass'] }),
          client.invalidateQueries({ queryKey: queryKeys.onchainPass.access(passId) }),
        ]);
      }
    }
  };

  return (
    <section aria-label={words.label} className="space-y-4">
      <h2 className="text-heading font-semibold text-st-fg">{soldOut ? words.buy : words.sell}</h2>
      {soldOut && (
        <p className="flex flex-wrap gap-x-4 text-ui tabular-nums text-st-fg-2">
          <span>{lowest ? words.lowest(formatPrice(lowest.priceAtomic)) : words.none}</span>
          {data.lastSoldAtomic && <span>{words.last(formatPrice(data.lastSoldAtomic))}</span>}
        </p>
      )}
      {keys.some((key) => key.state === 'reserved' || key.state === 'claiming') && <p className="text-ui text-st-fg-2">{words.claimFirst}</p>}
      {listable.length > 0 && (
        <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => {
          event.preventDefault();
          void run(async () => {
            const selected = keyId || listable[0]?.id;
            if (!selected || !address || !wallet || !/^\d{1,18}(?:\.\d{1,6})?$/.test(price) || parseUnits(price, 6) < BigInt(1_000_000)) {
              throw new Error(words.failures.price);
            }
            const id = crypto.randomUUID();
            const message = ['Base.tube Content Pass resale', String(data.chainId), passId, selected, id, parseUnits(price, 6).toString()].join('\n');
            const signature = await wallet.signMessage({ account: address, message });
            await api.post(`/api/v1/passes/${passId}/market/listings`, { keyId: selected, id, price, signature });
            setPrice('');
          });
        }}>
          <Field label={words.which}>
            <Select value={keyId || listable[0].id} onChange={(event) => setKeyId(event.target.value)}>
              {listable.map((key) => <option value={key.id} key={key.id}>{words.named(String(key.tokenId))}</option>)}
            </Select>
          </Field>
          <Field label={words.price}><Input className="w-36" inputMode="decimal" value={price} onChange={(event) => setPrice(event.target.value)} required /></Field>
          <Button type="submit" variant="solid" loading={busy}>{words.list}</Button>
          <p className="basis-full text-ui-sm text-st-fg-2">{words.split(pctText(terms.sellerPct), pctText(terms.creatorPct), pctText(terms.platformPct))}</p>
        </form>
      )}
      {listings.filter((listing) => listing.mine || soldOut).map((listing) => (
        <div className="flex items-center justify-between gap-3 border-b border-st-line py-2.5 text-ui tabular-nums text-st-fg" key={listing.id}>
          <span className="flex gap-3">{formatPrice(listing.priceAtomic)}{listing.mine && <span className="text-st-fg-2">{words.mine}</span>}</span>
          {listing.mine ? (
            <Button disabled={busy || listing.reserved} onClick={() => void run(async () => {
              await api.post(`/api/v1/passes/market/listings/${listing.id}/cancel`);
            }, false)}>{words.cancel}</Button>
          ) : (
            <Button disabled={busy || (listing.reserved && !listing.reservedByYou) || !!pending || !!order} onClick={() => void run(async () => {
              if (clerk.isSignedIn) {
                const link = await linkWallet();
                if (!link.ok) throw new Error(link.details);
              }
              if (!activeSession.current) return;
              const reserved = await api.post<Order>(`/api/v1/passes/market/listings/${listing.id}/reserve`);
              setOrder(reserved.data);
            })}>{listing.reservedByYou ? words.resume : listing.reserved ? words.reserved : words.reserve}</Button>
          )}
        </div>
      ))}
      {order && !pending && (
        <div className="flex flex-wrap items-center gap-3">
          <Button disabled={busy} onClick={() => void run(async () => {
            if (!address || address.toLowerCase() !== order.buyerWallet.toLowerCase()) throw new Error(words.failures.wrongWallet);
            if (!(Date.parse(order.expiresAt) > Date.now())) {
              setOrder(null);
              throw new Error(words.failures.expired);
            }
            const chain = config.chains.find((candidate) => candidate.id === order.chainId);
            if (!chain) throw new Error(words.failures.network);
            if (wallet?.chain.id !== chain.id) await switchChainAsync({ chainId: chain.id });
            const active = await getWalletClient(config, { chainId: chain.id });
            if (!activeSession.current || active.account.address.toLowerCase() !== order.buyerWallet.toLowerCase()) {
              throw new Error(words.failures.reconnect);
            }
            if (!(Date.parse(order.expiresAt) > Date.now())) {
              setOrder(null);
              throw new Error(words.failures.expired);
            }
            const previous = readPayment(paymentKey);
            if (previous) {
              setPendingPayment(previous);
              return;
            }
            const hash = await active.sendTransaction({
              account: address, chain, to: order.token,
              data: encodeFunctionData({ abi: paymentAbi, functionName: 'transfer', args: [order.splitAddress, BigInt(order.priceAtomic)] }),
            });
            const payment = { orderId: order.orderId, hash };
            setPendingPayment(payment);
            try { localStorage.setItem(paymentKey, JSON.stringify(payment)); } catch {}
            await confirm(payment);
          })}>{words.pay(formatPrice(order.priceAtomic))}</Button>
          <p className="text-ui-sm text-st-fg-2">{words.until(new Date(order.expiresAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }))}</p>
        </div>
      )}
      {pending && (
        <Button disabled={busy} onClick={() => void run(() => confirm(pending), false)}>{words.check}</Button>
      )}
      {notice && <p role="status" className="text-ui text-st-fg">{notice}</p>}
      {error && <p role="alert" className="text-ui text-st-danger-fg">{error}</p>}
    </section>
  );
}
