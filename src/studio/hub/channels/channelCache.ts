import type { QueryClient } from '@tanstack/react-query';
import type { Channel } from '../../../types/channel';

/** Changes the creator's list of channels on screen at once, whatever page reads it. */
const changeList = (client: QueryClient, change: (channels: Channel[]) => Channel[]) =>
  client.setQueriesData<Channel[]>({ queryKey: ['myChannels'] }, (channels) => (Array.isArray(channels) ? change(channels) : channels));

/** Everything that shows a channel reads it again. */
const readAgain = (client: QueryClient) =>
  Promise.all(['myChannels', 'channels', 'channel', 'channel-overview', 'youtubeLink'].map((key) => client.invalidateQueries({ queryKey: [key] })));

/** A channel was made or changed. The newest comes first, as the server lists them. */
export function putChannel(client: QueryClient, saved: Channel): void {
  changeList(client, (channels) => (channels.some(({ id }) => id === saved.id)
    ? channels.map((channel) => (channel.id === saved.id ? { ...channel, ...saved } : channel))
    : [saved, ...channels]));
  void readAgain(client);
}

/** A channel was deleted: nothing may show it again, not even from memory. */
export function dropChannel(client: QueryClient, gone: Channel): void {
  changeList(client, (channels) => channels.filter(({ id }) => id !== gone.id));
  for (const key of ['channel', 'channel-overview']) client.removeQueries({ queryKey: [key] });
  void readAgain(client);
}
