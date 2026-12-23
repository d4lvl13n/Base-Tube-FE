import { useEffect, useRef, useState } from 'react';
import { ctrApi } from '../../api/ctr';
import type { AuditContext, CTRUsageAccess, ThumbnailAudit } from '../../types/ctr';
import { updateCTRUsageFromOperation } from '../../utils/usageAccess';
import { editor } from '../copy/editor';

export interface ComparisonConcept {
  id: string;
  imageUrl: string;
  name: string;
}

export interface ComparisonOptions {
  concepts: ComparisonConcept[];
  context?: AuditContext;
  /** The page's own balance. Without it, this reads the account's. */
  usageAccess?: CTRUsageAccess | null;
  onComplete?: () => void | Promise<void>;
}

const text = editor.comparison;
const LIMIT = 5;

/**
 * Audience opinions on several images, one paid audit each, only on a click. What was already
 * audited is kept and never paid twice; an image that changed needs a new audit.
 */
export function useComparison({ concepts, context, onComplete, usageAccess }: ComparisonOptions) {
  const [localAccess, setAccess] = useState<CTRUsageAccess | null>(null);
  const [results, setResults] = useState<Record<string, ThumbnailAudit>>({});
  const [failures, setFailures] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const running = useRef(false);
  const mounted = useRef(true);
  const shared = usageAccess !== undefined;
  const access = shared ? usageAccess : localAccess;
  const candidates = concepts.slice(0, LIMIT);
  const contextKey = JSON.stringify([context?.title || '', context?.description || '', context?.niche || '', context?.tags || []]);
  const keyFor = (concept: ComparisonConcept) => JSON.stringify([concept.imageUrl, contextKey]);
  const signature = JSON.stringify(candidates.map(keyFor));
  const latestSignature = useRef(signature);
  latestSignature.current = signature;
  const complete = useRef(onComplete);
  complete.current = onComplete;

  const pending = candidates.filter((concept, index) => !results[keyFor(concept)] && candidates.findIndex((other) => keyFor(other) === keyFor(concept)) === index);
  const rate = access?.mode === 'credits' ? access.pricing?.ctr.auditWithPersonas : undefined;
  const total = rate === undefined ? undefined : rate * pending.length;
  const remaining = access?.mode === 'quota' ? access.quota.audit.remaining : undefined;
  const allowed = access?.mode === 'credits'
    ? total !== undefined && access.creditInfo.available >= total
    : remaining !== undefined && (remaining === -1 || remaining >= pending.length);

  useEffect(() => {
    mounted.current = true;
    if (!shared) ctrApi.getQuota().then((value) => { if (mounted.current) setAccess(value); }).catch(() => { if (mounted.current) setError(text.noAccess); });
    return () => { mounted.current = false; };
  }, [shared]);

  const readAccess = async () => {
    try {
      if (shared) await complete.current?.(); else setAccess(await ctrApi.getQuota());
      setError('');
    } catch {
      setError(text.noAccess);
    }
  };

  const compare = async () => {
    if (running.current || !pending.length) return;
    if (!access) return void await readAccess();
    if (!allowed) return;
    running.current = true;
    setBusy(true);
    setError('');
    try {
      for (const concept of pending) {
        // The images changed under the comparison: nothing more is paid for the old ones.
        if (!mounted.current || latestSignature.current !== signature) break;
        const key = keyFor(concept);
        try {
          const result = await ctrApi.auditThumbnail({ imageUrl: concept.imageUrl, includePersonas: true, context });
          if (!mounted.current) break;
          if (!result.audit || !Number.isFinite(result.audit.overallScore)) throw new Error(text.unusable);
          setResults((previous) => ({ ...previous, [key]: result.audit }));
          setFailures((previous) => ({ ...previous, [key]: '' }));
          if (!shared) setAccess((previous) => (previous ? updateCTRUsageFromOperation(previous, result, 'audit') || previous : previous));
        } catch (failure) {
          if (!mounted.current) break;
          const { response, message: own } = failure as { message?: string; response?: { status?: number; data?: { error?: { message?: string } } } };
          const message = response?.data?.error?.message || own || text.failed;
          setFailures((previous) => ({ ...previous, [key]: message }));
          if ([401, 402, 429].includes(response?.status ?? 0)) {
            setError(message);
            break;
          }
        } finally {
          // A paid request can settle even after the creator has left this page.
          if (shared) { try { await complete.current?.(); } catch { /* Keep what was read when a balance refresh fails. */ } }
        }
      }
    } finally {
      running.current = false;
      if (mounted.current) {
        setBusy(false);
        if (!shared) {
          try {
            const next = await ctrApi.getQuota();
            if (mounted.current) setAccess(next);
          } catch { /* Keep the last balance the server gave. */ }
          try { if (mounted.current) await complete.current?.(); } catch { /* The opinions stay if the page's own refresh fails. */ }
        }
      }
    }
  };

  return {
    candidates: candidates.map((concept) => ({ ...concept, audit: results[keyFor(concept)] as ThumbnailAudit | undefined, failure: failures[keyFor(concept)] })),
    compare,
    busy,
    error,
    access,
    allowed,
    /** Images still to audit, and what that costs when it is paid with credits. */
    pending: pending.length,
    total,
    remaining,
    shared,
  };
}
