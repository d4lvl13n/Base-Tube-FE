import { useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';

export const TABS = ['video', 'edit', 'audit'] as const;
export const VIEWS = ['ideas', 'one', 'all', 'compare', 'youtube'] as const;
export type Tab = typeof TABS[number];
export type View = typeof VIEWS[number];

type Key = 'tab' | 'view' | 'version' | 'source' | 'video';
export type AddressChange = Partial<Record<Key, string | null>>;

const read = <T extends string>(value: string | null, allowed: readonly T[]) => (allowed.includes(value as T) ? value as T : null);

/**
 * Where a person is in a project: the tool, the view and the version, all in the address.
 * One `go` changes several at once, and two calls in the same moment add up.
 */
export function useProjectAddress() {
  const [params, setParams] = useSearchParams();
  const latest = useRef(params);
  latest.current = params;
  const write = useRef(setParams);
  write.current = setParams;
  const go = useCallback((change: AddressChange, { push = false }: { push?: boolean } = {}) => {
    const next = new URLSearchParams(latest.current);
    (Object.keys(change) as Key[]).forEach((key) => {
      const value = change[key];
      if (value) next.set(key, value);
      else next.delete(key);
    });
    if (next.toString() === latest.current.toString()) return;
    latest.current = next;
    write.current(next, { replace: !push, preventScrollReset: true });
  }, []);
  return {
    tab: read(params.get('tab'), TABS),
    view: read(params.get('view'), VIEWS),
    version: params.get('version'),
    source: params.get('source'),
    video: params.get('video'),
    go,
  };
}

export type ProjectAddress = ReturnType<typeof useProjectAddress>;
