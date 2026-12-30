import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { useConnectModal } from '@rainbow-me/rainbowkit';
import { useAccount } from 'wagmi';
import { passCheckoutPayload } from '../../../constants/passConsent';
import { useCryptoDirectBuy } from '../../../hooks/useOnchainPass';
import { useCheckout } from '../../../hooks/usePass';
import { useRequireAuth } from '../../../hooks/useRequireAuth';
import type { Pass } from '../../../types/pass';
import { getStoredAttribution } from '../../../utils/attribution';
import { readCryptoCheckoutContext } from '../../../utils/checkoutStorage';
import { getPassErrorMessage } from '../../../utils/passErrorMessages';
import { ALL_RESERVED_TEXT, displayedUnitPrice, priceChangedText, pricingOf, pricingRefusalOf, tierQuantityNote, type PassPricingDto } from '../../../utils/passPricing';
import { allowanceSentence, buyerAllowanceOf, checkoutQuantityCeiling, MAX_CHECKOUT_QUANTITY, perPersonText } from '../../../utils/passTerms';
import { pass as copy } from '../../copy/pass';
import { canBuy, leftToBuy } from './offer';

const words = copy.pay;
export type PayMethod = 'card' | 'crypto';
type Resumed = { passId?: string; message?: string; txHash?: string | null; explorerUrl?: string | null } | undefined;

export interface CheckoutOptions {
  /** A payment by wallet that went on alone has news: the panel opens. */
  onOpen: () => void;
  /** The price is no longer the one on the page. */
  onPriceMoved: () => void;
}

/** Paying for a pass, by card or from a wallet: how many, what was agreed to, and what the server answers. */
export function usePassCheckout(pass: Pass, { onOpen, onPriceMoved }: CheckoutOptions) {
  const { isConnected } = useAccount();
  const { openConnectModal } = useConnectModal();
  const requireAuth = useRequireAuth();
  const card = useCheckout();
  const crypto = useCryptoDirectBuy(pass.id);
  const { markCompletedFromResume, markConflictFromResume } = crypto;

  const [method, setMethod] = useState<PayMethod>('card');
  const [quantity, setQuantity] = useState(1);
  const [terms, setTerms] = useState(false);
  const [withdrawal, setWithdrawal] = useState(false);
  const [contact, setContact] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  /** The wallet's payment takes the place of the form. */
  const [following, setFollowing] = useState(false);

  // The price on offer. A refusal brings the new one, so the next press sends the price now on screen.
  const [refused, setRefused] = useState<PassPricingDto | null>(null);
  useEffect(() => setRefused(null), [pass.pricing]);
  const known = useMemo(() => pricingOf(pass), [pass]);
  const pricing = refused ?? known;
  const unitCents = displayedUnitPrice(pricing, pass.price_cents) ?? pass.price_cents;
  const buyable = canBuy(pass, pricing);

  // One checkout stays at one price: on a tiered pass, what is left at it.
  const left = pricing.mode === 'tiered' ? (pricing.state === 'on_sale' ? pricing.leftAtCurrentPrice : 0) : leftToBuy(pass);
  const allowance = buyerAllowanceOf(pass);
  const ceiling = checkoutQuantityCeiling(left, allowance, MAX_CHECKOUT_QUANTITY);
  const most = Math.max(1, ceiling);
  const perBuyer = allowance?.maxPerBuyer ?? (pass.max_per_buyer && pass.max_per_buyer > 0 ? pass.max_per_buyer : null);
  const limit = tierQuantityNote(pricing, ceiling) ?? allowanceSentence(allowance) ?? (perBuyer ? words.limit(perPersonText(perBuyer)) : null);
  useEffect(() => { setQuantity((now) => Math.min(Math.max(1, now), most)); }, [most]);

  // Read once per visit; undefined when nothing is recorded or the browser asks not to be tracked.
  const attribution = useMemo(() => getStoredAttribution(), []);
  const agreed = terms && withdrawal;
  const consent = passCheckoutPayload(pass.sale_consent, terms, withdrawal, { creatorContactConsent: contact, attribution });

  const walletBusy = crypto.isPending || ['reserving', 'awaiting-signature', 'tx-pending', 'confirming', 'polling'].includes(crypto.phase);

  // A payment that was finished after a reload, or that was refused then.
  useEffect(() => {
    const news = (apply: (detail: NonNullable<Resumed>) => void) => (event: Event) => {
      const detail = (event as CustomEvent).detail as Resumed;
      if (!detail?.passId || detail.passId !== pass.id) return;
      apply(detail);
      setMethod('crypto');
      setFollowing(true);
      onOpen();
    };
    const resumed = news(({ txHash, explorerUrl }) => markCompletedFromResume({ txHash: txHash ?? null, explorerUrl: explorerUrl ?? null }));
    const conflict = news(({ message, txHash, explorerUrl }) => markConflictFromResume(message ?? '', { txHash: txHash ?? null, explorerUrl: explorerUrl ?? null }));
    window.addEventListener('crypto-purchase:resumed', resumed);
    window.addEventListener('crypto-purchase:conflict', conflict);
    return () => {
      window.removeEventListener('crypto-purchase:resumed', resumed);
      window.removeEventListener('crypto-purchase:conflict', conflict);
    };
  }, [markCompletedFromResume, markConflictFromResume, onOpen, pass.id]);

  /** A refusal about the price or the number left: it is said, and the new price is on screen for the next press. */
  const refusedForPrice = (error: unknown): boolean => {
    const refusal = pricingRefusalOf(axios.isAxiosError(error) ? error.response?.data : null);
    if (!refusal) return false;
    if (refusal.pricing) setRefused(refusal.pricing);
    if (refusal.code === 'PRICE_CHANGED' && refusal.unitPriceCents != null) {
      const { maxQuantity } = refusal;
      if (maxQuantity) setQuantity((now) => Math.min(now, maxQuantity));
      setProblem(words.newPrice(priceChangedText(refusal.unitPriceCents, pass.currency || 'EUR')));
      onPriceMoved();
      return true;
    }
    if (refusal.code === 'QUANTITY_SPANS_PRICE_TIERS' && refusal.maxQuantity) {
      setQuantity(refusal.maxQuantity);
      setProblem(getPassErrorMessage(error).message);
      return true;
    }
    if (refusal.code === 'PASS_ALL_RESERVED') { setProblem(ALL_RESERVED_TEXT); return true; }
    return false;
  };

  const payByCard = async () => {
    if (card.isPending || !agreed || !buyable) return;
    if (!await requireAuth()) return;
    setProblem(null);
    card.mutate({ passId: pass.id, consent, quantity, expectedUnitPriceCents: unitCents ?? null }, {
      onError: (error) => { if (!refusedForPrice(error)) setProblem(getPassErrorMessage(error).message); },
    });
  };

  const payByWallet = async () => {
    if (!buyable || !agreed || walletBusy) return;
    if (!isConnected) {
      try { sessionStorage.setItem('wallet_connect_intent', 'transaction'); } catch { /* The wallet still opens. */ }
      openConnectModal?.();
      return;
    }
    crypto.resetPhase();
    setProblem(null);
    if (!await requireAuth()) return;
    setFollowing(true);
    try {
      const { hash, explorerUrl } = await crypto.mutateAsync({ quantity, confirmations: 1, consent, expectedUnitPriceCents: unitCents ?? null });
      if (explorerUrl) window.dispatchEvent(new CustomEvent('tx:submitted', { detail: { hash, explorerUrl } }));
    } catch (error) {
      // What went wrong is in the phase of the payment. A price refusal goes back to the form, with the new price.
      if (refusedForPrice(error)) setFollowing(false);
    }
  };

  /** A payment already sent is only confirmed again: it is never sent twice. */
  const payAgain = async () => {
    const waiting = readCryptoCheckoutContext();
    if (waiting?.passId === pass.id && waiting.purchaseId && waiting.txHash) { await crypto.retryPendingConfirmation(); return; }
    if (agreed) await payByWallet(); else setFollowing(false);
  };

  return {
    method, chooseMethod: (next: PayMethod) => { if (!walletBusy) { setProblem(null); setMethod(next); } },
    quantity, setQuantity: (next: number) => setQuantity(Math.min(most, Math.max(1, next))), most, limit,
    pricing, unitCents, buyable,
    terms, setTerms, withdrawal, setWithdrawal, contact, setContact, agreed,
    problem, walletConnected: isConnected,
    busy: card.isPending || walletBusy,
    pay: method === 'card' ? payByCard : payByWallet, payAgain,
    following, backToForm: () => { crypto.resetPhase(); setFollowing(false); },
    wallet: { phase: crypto.phase, message: crypto.errorMessage, explorerUrl: crypto.lastExplorerUrl, conflict: crypto.hardConflict },
  };
}
export type PassCheckout = ReturnType<typeof usePassCheckout>;
