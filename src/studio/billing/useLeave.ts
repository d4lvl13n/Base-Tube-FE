import { useCallback, useEffect, useRef, useState } from 'react';
import { plainApiError, type PlainApiError } from '../../utils/plainApiError';

/** Why the page did not leave, in plain words. `technical` is shown in development only. */
export type LeaveProblem = Pick<PlainApiError, 'message' | 'technical'>;

export interface LeaveStep {
  /** Sends the browser away and answers true, or answers false when there was no address to go to. */
  go: () => Promise<boolean>;
  failed: string;
  unavailable: string;
  /** Handles a refusal that needs more than a sentence; true when it did. */
  onFailure?: (failure: unknown) => boolean;
}

/**
 * One trip to Stripe at a time. `leaving` names the button that was pressed, and stays set
 * while the browser loads Stripe, so nothing can be paid twice.
 */
export function useLeave() {
  const [leaving, setLeaving] = useState<string | null>(null);
  const [problem, setProblem] = useState<LeaveProblem | null>(null);
  const busy = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    // Back from Stripe with the browser's Back button: the page returns exactly as it was left.
    const restored = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      busy.current = false;
      setLeaving(null);
    };
    window.addEventListener('pageshow', restored);
    return () => {
      mounted.current = false;
      window.removeEventListener('pageshow', restored);
    };
  }, []);
  const leave = useCallback(async (key: string, step: LeaveStep) => {
    if (busy.current) return;
    busy.current = true;
    setLeaving(key);
    setProblem(null);
    try {
      if (await step.go()) return;
      if (mounted.current) setProblem({ message: step.unavailable, technical: 'no address in the response' });
    } catch (failure) {
      if (mounted.current && !step.onFailure?.(failure)) setProblem(plainApiError(failure, step.failed));
    }
    busy.current = false;
    if (mounted.current) setLeaving(null);
  }, []);
  return { leaving, problem, leave };
}
