import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { billingErrorDetails, subscriptionsApi } from '../../api/subscriptions';
import { useStudioAccount } from '../../hooks/useStudioAccount';
import { notifyStudioUsageChanged } from '../../hooks/useStudioBalance';
import { subscriptionKey, useUpgradePreview } from '../../hooks/useSubscription';
import type { MySubscription, SubscriptionPlanId } from '../../types/subscription';
import { formatMoney } from '../../utils/money';
import { plainApiError, type PlainApiError } from '../../utils/plainApiError';
import { billing } from '../copy/billing';

interface Quote { amountDueCents: number; currency: string; prorationDate: number }

function changedQuote(details: Record<string, unknown> | null): Quote | null {
  if (!details || typeof details.amountDueCents !== 'number' || typeof details.currency !== 'string' || typeof details.prorationDate !== 'number') return null;
  return { amountDueCents: details.amountDueCents, currency: details.currency, prorationDate: details.prorationDate };
}

/**
 * An upgrade in place, in one click: the charge is read as soon as this is on screen, to go
 * on the button. A changed amount goes on the same button and the next click pays it.
 */
export function useUpgrade(planId: SubscriptionPlanId | null, onUpgraded?: (me: MySubscription) => void) {
  const account = useStudioAccount();
  const client = useQueryClient();
  const preview = useUpgradePreview(planId);
  // The new amount belongs to one plan: the next plan up has its own.
  const [moved, setMoved] = useState<{ planId: SubscriptionPlanId; quote: Quote } | null>(null);
  const changed = moved && moved.planId === planId ? moved.quote : null;
  const [declined, setDeclined] = useState(false);
  const [problem, setProblem] = useState<PlainApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<MySubscription | null>(null);
  const running = useRef(false);
  /** One upgrade per opening: once paid, the account's next plan up must not take the same click. */
  const paid = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const quote: Quote | null = changed ?? preview.data ?? null;

  const run = async () => {
    if (!planId || !quote || running.current || paid.current) return;
    running.current = true;
    setBusy(true);
    setDeclined(false);
    setProblem(null);
    try {
      const me = await subscriptionsApi.upgrade({ planId, prorationDate: quote.prorationDate });
      paid.current = true;
      client.setQueryData(subscriptionKey(account), me);
      void client.invalidateQueries({ queryKey: ['thumbnail-studio', account, 'subscription-upgrade'] });
      // The new credits: every balance on screen reads the server again.
      notifyStudioUsageChanged();
      if (mounted.current) setDone(me);
      onUpgraded?.(me);
    } catch (failure) {
      if (!mounted.current) return;
      const { code, details } = billingErrorDetails(failure);
      const next = code === 'PRICE_CHANGED' ? changedQuote(details) : null;
      if (code === 'PAYMENT_FAILED') setDeclined(true);
      else if (next) setMoved({ planId, quote: next });
      else setProblem(plainApiError(failure, billing.upgrade.failed));
    } finally {
      running.current = false;
      if (mounted.current) setBusy(false);
    }
  };

  return {
    /** The charge as read, "$12.40"; null when there is nothing to pay now. Only meaningful once `ready`. */
    charge: quote && quote.amountDueCents > 0 ? formatMoney(quote.amountDueCents, quote.currency) : null,
    ready: Boolean(quote),
    /** The amount moved since it was read: it is on the button, and said once. */
    changedTo: changed && !busy && !declined && !problem ? formatMoney(changed.amountDueCents, changed.currency) : null,
    creditsAdded: changed ? null : preview.data?.creditsAddedNow || null,
    unavailable: preview.error && !changed ? plainApiError(preview.error, billing.upgrade.unavailable) : null,
    declined,
    problem,
    busy,
    done,
    run,
  };
}
export type Upgrade = ReturnType<typeof useUpgrade>;
