import { useCallback, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { thumbnailStudioApi, studioError } from '../../api/thumbnailStudio';
import { useStudioAccount } from '../../hooks/useStudioAccount';
import { subscriptionKey } from '../../hooks/useSubscription';
import type { StudioPage, StudioProfile } from '../../types/thumbnailStudio';

/** The account's channel styles, to change them. The server calls them profiles. */
export function useManagedStyles() {
  const account = useStudioAccount();
  const client = useQueryClient();
  const queryKey = ['thumbnail-studio', account, 'profiles'];
  const query = useQuery({ queryKey, queryFn: () => thumbnailStudioApi.profiles(), retry: false });
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState('');

  /** Reads the list again and gives it. The pickers of the other pages and the plan's count follow. */
  const refresh = useCallback(async () => {
    const key = ['thumbnail-studio', account, 'profiles'];
    await client.invalidateQueries({ queryKey: key });
    void client.invalidateQueries({ queryKey: ['thumbnail-studio', account, 'channel-styles'] });
    void client.invalidateQueries({ queryKey: subscriptionKey(account) });
    return client.getQueryData<StudioPage<StudioProfile>>(key)?.items ?? [];
  }, [client, account]);

  const cursor = query.data?.nextCursor;
  const loadMore = async () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    setMoreError('');
    try {
      const next = await thumbnailStudioApi.profiles({ cursor });
      client.setQueryData<typeof query.data>(queryKey, (current) => ({ items: [...(current?.items ?? []), ...next.items], nextCursor: next.nextCursor }));
    } catch (failure) {
      setMoreError(studioError(failure).message);
    } finally {
      setLoadingMore(false);
    }
  };

  return { query, styles: query.data?.items ?? [], refresh, hasMore: Boolean(cursor), loadMore, loadingMore, moreError };
}
