import { useCallback, useState } from 'react';

/** The page is pulled down: the mark turns until what it asked for has answered. */
export function useRefresh(read: () => Promise<unknown>): { refreshing: boolean; onRefresh: () => void } {
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void read().catch(() => undefined).finally(() => setRefreshing(false));
  }, [read]);
  return { refreshing, onRefresh };
}
