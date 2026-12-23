import { useQuery } from '@tanstack/react-query';
import { useChannelSelection } from '../../../contexts/ChannelSelectionContext';
import { channelQueryOptions } from '../../../queries/publicContent';
import type { Channel } from '../../../types/channel';
import { stripHandleSuffix } from '../../../utils/handleUtils';

/** The error of a channel nobody has: it is read by id or by handle, and each says it in its own way. */
const isMissing = (reason: unknown): boolean => {
  const { code, response } = (reason ?? {}) as { code?: string; response?: { status?: number } };
  return [400, 404].includes(response?.status ?? 0) || code === 'CHANNEL_NOT_FOUND' || code === 'NOT_FOUND';
};

interface OwnChannel {
  channel?: Channel;
  state: 'ready' | 'loading' | 'failed' | 'missing';
  retry: () => void;
}

/** The creator's channel an address names, by its id or its handle. Somebody else's is `missing`. */
export function useOwnChannel(named: string): OwnChannel {
  const { channels, isLoading, isError, retry } = useChannelSelection();
  const mine = channels.find(({ id }) => String(id) === named)
    ?? channels.find(({ handle }) => stripHandleSuffix(handle) === stripHandleSuffix(named.toLowerCase()));
  // The list stops at ten: a channel that is not in it is read on its own.
  const alone = useQuery({
    ...channelQueryOptions(named),
    enabled: !mine && !isLoading && !isError,
    retry: (failures, reason) => !isMissing(reason) && failures < 2,
  });

  if (mine) return { channel: mine, state: 'ready', retry };
  if (isLoading) return { state: 'loading', retry };
  if (isError) return { state: 'failed', retry };
  if (alone.data) return alone.data.isOwner ? { channel: alone.data, state: 'ready', retry } : { state: 'missing', retry };
  if (alone.isError && !alone.isFetching) return { state: isMissing(alone.error) ? 'missing' : 'failed', retry: () => void alone.refetch() };
  return { state: 'loading', retry };
}
