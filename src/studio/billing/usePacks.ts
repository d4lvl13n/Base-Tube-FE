import { useCallback, useEffect, useRef, useState } from 'react';
import { creditsApi } from '../../api/credits';
import type { CreditPack } from '../../types/ctr';
import { plainApiError, type PlainApiError } from '../../utils/plainApiError';
import { billing } from '../copy/billing';
import { bestValuePackId } from './packs';

export interface Packs {
  packs: CreditPack[];
  loading: boolean;
  error: PlainApiError | null;
  reload: () => void;
  selected: CreditPack | null;
  select: (id: string) => void;
}

/** The one-time credit packs on sale. The best value starts selected, so the usual purchase is one click. */
export function usePacks(): Packs {
  const [packs, setPacks] = useState<CreditPack[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<PlainApiError | null>(null);
  const [selectedId, select] = useState<string | null>(null);
  const mounted = useRef(true);
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await creditsApi.getPacks();
      if (!mounted.current) return;
      setPacks(result);
      select((current) => (current && result.some((pack) => pack.id === current) ? current : bestValuePackId(result)));
    } catch (failure) {
      if (mounted.current) setError(plainApiError(failure, billing.packs.failed));
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, []);
  useEffect(() => {
    mounted.current = true;
    void load();
    return () => { mounted.current = false; };
  }, [load]);
  return { packs, loading, error, reload: () => void load(), selected: packs.find((pack) => pack.id === selectedId) ?? null, select };
}
