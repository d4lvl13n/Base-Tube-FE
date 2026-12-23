import { useQuery, useQueryClient } from '@tanstack/react-query';
import { youtubeAuthApi } from '../../../api/youtubeAuth';
import { useStudioAccount } from '../../../hooks/useStudioAccount';

/**
 * The account's one YouTube connection, and the handle of the channel it is on or would go to.
 * It is read again when `handle` changes: an answer with the old one would point to nobody.
 */
export function useYouTubeLink(handle: string) {
  const client = useQueryClient();
  const key = ['youtubeLink', useStudioAccount(), handle];
  const link = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { linked, channel_title: title, handle: on } = await youtubeAuthApi.getStatus();
      // A request that failed answers "not connected", but without a handle: the server always sends one.
      if (on === undefined) throw new Error('not read');
      return { linked: Boolean(linked), title: title || null, on };
    },
    retry: 1,
  });
  const disconnect = async () => {
    const { cleanupStatus } = await youtubeAuthApi.unlink();
    client.setQueryData(key, link.data && { ...link.data, linked: false, title: null });
    for (const changed of ['youtubeLink', 'myChannels']) void client.invalidateQueries({ queryKey: [changed] });
    return cleanupStatus;
  };
  return { ...link, disconnect };
}
