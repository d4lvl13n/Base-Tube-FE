import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { creditsApi } from '../../api/credits';
import { useStudioAccountState } from '../../hooks/useStudioAccount';
import { invalidateStudioBalance, notifyStudioUsageChanged } from '../../hooks/useStudioBalance';
import { plainApiError } from '../../utils/plainApiError';

export const PACK_POLL_INTERVAL_MS = 2500;
export const PACK_MAX_POLLS = 6;

export type PackConfirmation = 'no-session' | 'signed-out' | 'polling' | 'confirmed' | 'slow' | 'error';

/**
 * After Stripe Checkout, the credits of a pack arrive through Stripe's own message to the server.
 * They are here when the purchase of this very checkout is in the account's history: a higher
 * balance proves nothing, it can come from another purchase. Never a false "done", never an
 * endless wait.
 */
export function usePackConfirmation(sessionId: string | null) {
  const { account, resolved } = useStudioAccountState();
  const client = useQueryClient();
  const [run, setRun] = useState(0);
  const [status, setStatus] = useState<PackConfirmation>(sessionId ? 'polling' : 'no-session');
  const [added, setAdded] = useState<number | null>(null);
  const [available, setAvailable] = useState<number | null>(null);
  const [technical, setTechnical] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionId || !resolved) return;
    if (account === 'anonymous') { setStatus('signed-out'); return; }
    setStatus('polling');
    let left = PACK_MAX_POLLS;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let gone = false;
    const read = async () => {
      try {
        const [{ creditInfo }, entries] = await Promise.all([creditsApi.getCreditBalance(), creditsApi.getCreditLedger({ limit: 100 })]);
        if (gone) return;
        setAvailable(creditInfo.available);
        const purchase = entries.find((entry) => entry.type === 'purchase' && entry.balanceDelta > 0 && entry.metadata?.sessionId === sessionId);
        left -= 1;
        if (purchase) {
          setAdded(purchase.balanceDelta);
          setStatus('confirmed');
          void invalidateStudioBalance(client, account);
          notifyStudioUsageChanged();
        } else if (left <= 0) setStatus('slow');
        else timer = setTimeout(read, PACK_POLL_INTERVAL_MS);
      } catch (failure) {
        if (gone) return;
        setTechnical(plainApiError(failure).technical);
        setStatus('error');
      }
    };
    void read();
    return () => { gone = true; if (timer) clearTimeout(timer); };
  }, [sessionId, account, resolved, client, run]);

  return { status, added, available, technical, checkAgain: () => setRun((value) => value + 1) };
}
