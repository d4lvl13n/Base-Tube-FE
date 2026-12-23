import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { subscriptionsApi } from '../../api/subscriptions';
import { useStudioAccountState } from '../../hooks/useStudioAccount';
import { notifyStudioUsageChanged } from '../../hooks/useStudioBalance';
import { subscriptionKey } from '../../hooks/useSubscription';
import type { MySubscription } from '../../types/subscription';
import { plainApiError } from '../../utils/plainApiError';
import { billing } from '../copy/billing';

export const BILLING_POLL_INTERVAL_MS = 2000;
/** 30 reads 2 seconds apart: about a minute. */
export const BILLING_MAX_POLLS = 30;

/** The plan is on, with its credits. A free trial counts. */
export const planIsReady = (me: MySubscription) =>
  (me.subscription?.status === 'active' || me.subscription?.status === 'trialing') &&
  me.credits.subscription.available > 0;

export type PlanConfirmation = 'no-session' | 'waiting-account' | 'signed-out' | 'polling' | 'confirmed' | 'slow' | 'error';

/**
 * After Stripe Checkout, the plan and its credits arrive through Stripe's own messages to the
 * server: the plan is read every 2 seconds for about a minute, until it is on with its credits.
 * Never a false "done", never an endless wait.
 */
export function usePlanConfirmation(sessionId: string | null) {
  const { account, resolved } = useStudioAccountState();
  const signedIn = account !== 'anonymous';
  const client = useQueryClient();
  const [run, setRun] = useState(0);
  const [status, setStatus] = useState<PlanConfirmation>(sessionId ? 'waiting-account' : 'no-session');
  const [me, setMe] = useState<MySubscription | null>(null);
  const [problem, setProblem] = useState<{ message: string; technical: string | null } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!sessionId || !resolved) return;
    if (!signedIn) {
      setStatus('signed-out');
      return;
    }
    let active = true;
    let polls = 0;
    setStatus('polling');
    const poll = async () => {
      try {
        const value = await subscriptionsApi.getMe();
        if (!active) return;
        setMe(value);
        client.setQueryData(subscriptionKey(account), value);
        if (planIsReady(value)) {
          setStatus('confirmed');
          // Every balance on screen reads the new credits.
          notifyStudioUsageChanged();
          return;
        }
      } catch (failure) {
        if (!active) return;
        const read = plainApiError(failure, billing.success.unreadable);
        if (read.status === 401 || read.status === 403) {
          setProblem(read);
          setStatus('error');
          return;
        }
        // A failed read counts as one try; the next one may work.
      }
      polls += 1;
      if (polls >= BILLING_MAX_POLLS) setStatus('slow');
      else timer.current = setTimeout(() => void poll(), BILLING_POLL_INTERVAL_MS);
    };
    void poll();
    return () => {
      active = false;
      if (timer.current) clearTimeout(timer.current);
    };
  }, [sessionId, resolved, signedIn, account, client, run]);

  return { status, me, problem, checkAgain: () => setRun((value) => value + 1) };
}
