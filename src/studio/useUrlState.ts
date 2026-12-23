import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

// Two changes in the same moment add up: the second starts from what the first wrote.
let written: { from: string; to: URLSearchParams } | null = null;

/**
 * A tab, filter, search or selection kept in the address, so the view can be shared and
 * survives a refresh. The default value leaves the address clean. Changing it replaces the
 * current entry: Back leaves the page, it does not replay filters. `push` keeps an entry.
 */
export function useUrlState<T extends string>(name: string, fallback: T, allowed?: readonly T[]): [T, (value: T, options?: { push?: boolean }) => void] {
  const [params, setParams] = useSearchParams();
  const raw = params.get(name) as T | null;
  const value = raw !== null && (!allowed || allowed.includes(raw)) ? raw : fallback;
  const set = useCallback((next: T, { push = false }: { push?: boolean } = {}) => {
    const from = params.toString();
    const copy = new URLSearchParams(written?.from === from ? written.to : params);
    if (next === fallback) copy.delete(name);
    else copy.set(name, next);
    written = { from, to: copy };
    queueMicrotask(() => { written = null; });
    setParams(copy, { replace: !push, preventScrollReset: true });
  }, [name, fallback, params, setParams]);
  return [value, set];
}
