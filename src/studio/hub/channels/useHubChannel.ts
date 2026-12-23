import { useEffect, useRef } from 'react';
import { useChannelSelection } from '../../../contexts/ChannelSelectionContext';
import type { Channel } from '../../../types/channel';

/**
 * Makes the whole hub about the channel of this page. `onSwitch` is told when another one is
 * then chosen in the menu's switcher, so the page can follow.
 */
export function useHubChannel(channel?: Channel, onSwitch?: (channelId: string) => void) {
  const { channels, selectedChannelId, setSelectedChannelId } = useChannelSelection();
  const listed = (channelId: string) => channels.some(({ id }) => String(id) === channelId);
  const id = channel && listed(String(channel.id)) ? String(channel.id) : null;
  // The channel the page and the hub were both on last: tells a new page from a new choice.
  const together = useRef<string | null>(null);
  useEffect(() => {
    if (!id) return;
    if (selectedChannelId === id) together.current = id;
    else if (together.current !== id) setSelectedChannelId(id);
    else if (listed(selectedChannelId)) onSwitch?.(selectedChannelId);
    // The functions change at every render; only a new page or a new choice matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, selectedChannelId]);
}
