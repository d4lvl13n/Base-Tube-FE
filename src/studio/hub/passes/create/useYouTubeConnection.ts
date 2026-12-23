import { useChannelSelection } from '../../../../contexts/ChannelSelectionContext';
import { useYouTubeLink } from '../../channels/useYouTubeLink';

/**
 * The account's YouTube connection, and the channel it is on or would go to. An account has one
 * connection, and the server decides which channel gets it: not always the one chosen in the hub.
 */
export function useYouTubeConnection() {
  const { channels, selectedChannel, isLoading } = useChannelSelection();
  const { data, isPending, refetch } = useYouTubeLink(selectedChannel?.handle ?? '');
  const on = data?.on;
  return {
    linked: Boolean(data?.linked),
    pending: isLoading || isPending,
    /** Could not be read: that is not the same as not connected. */
    unread: !isPending && !data,
    retry: () => void refetch(),
    /** `null`: there is no channel yet, connecting makes one. `undefined`: not known. */
    channel: on ? { name: channels.find(({ handle }) => handle === on)?.name ?? `@${on}`, chosen: !selectedChannel || selectedChannel.handle === on } : data && null,
  };
}
