import React, { useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useMember, useWhenSignedIn } from '../auth/session';
import { copy } from '../copy';
import { api } from '../lib/client';
import { haptics } from '../lib/haptics';
import { Button, toast } from '../ui';
import { type SiteChannel } from './content';

export type FollowedChannel = SiteChannel & { isSubscribed?: boolean; isOwner?: boolean };

/** Writes the new state wherever this channel is already read: its page and its videos. */
function remember(queryClient: QueryClient, id: SiteChannel['id'], follow: boolean) {
  const patch = <C extends FollowedChannel>(channel: C): C => (String(channel.id) !== String(id) ? channel : {
    ...channel,
    isSubscribed: follow,
    // A video names its channel without this count: it is not guessed.
    ...(channel.subscribers_count === undefined ? null : { subscribers_count: Math.max(0, channel.subscribers_count + (follow ? 1 : -1)) }),
  });
  queryClient.setQueriesData<{ pages: Array<{ channel?: FollowedChannel }> }>({ queryKey: ['channel'] }, (old) => old && {
    ...old, pages: old.pages.map((page) => (page.channel ? { ...page, channel: patch(page.channel) } : page)),
  });
  queryClient.setQueriesData<FollowedChannel>({ queryKey: ['followed'] }, (old) => old && patch(old));
  queryClient.setQueriesData<{ channel?: FollowedChannel }>({ queryKey: ['video'] }, (old) => (old?.channel ? { ...old, channel: patch(old.channel) } : old));
}

/** Follow a channel, or stop. The button answers at once; a refusal puts it back. */
export function SubscribeButton({ channel, style }: { channel: FollowedChannel; style?: StyleProp<ViewStyle> }) {
  const queryClient = useQueryClient();
  const whenSignedIn = useWhenSignedIn();
  const [asked, setAsked] = useState<boolean | null>(null);
  const member = useMember();
  // A video does not say whether the person follows its channel: the channel does.
  const unsaid = member && channel.isSubscribed === undefined;
  const said = useQuery({
    queryKey: ['followed', String(channel.id)],
    queryFn: async (): Promise<FollowedChannel> => (await api.channels.overview(channel.id, 1)).data.channel,
    enabled: unsaid,
  });
  const change = useMutation({
    // The server takes the number of the channel here, not its handle.
    mutationFn: (follow: boolean) => (follow ? api.channels.subscribe(channel.id) : api.channels.unsubscribe(channel.id)),
    onMutate: (follow) => { haptics.medium(); setAsked(follow); },
    onError: () => { setAsked(null); toast(copy.subscribe.failed); },
    onSuccess: (_none, follow) => {
      remember(queryClient, channel.id, follow);
      setAsked(null);
      void queryClient.invalidateQueries({ queryKey: ['subscribed'] });
    },
  });
  if (channel.isOwner ?? said.data?.isOwner) return null;
  const on = asked ?? channel.isSubscribed ?? Boolean(said.data?.isSubscribed);
  return (
    <Button
      loading={unsaid && said.isPending}
      variant={on ? 'secondary' : 'solid'}
      label={on ? copy.subscribe.done : copy.subscribe.action}
      accessibilityLabel={on ? copy.subscribe.stop(channel.name) : copy.subscribe.to(channel.name)}
      onPress={() => whenSignedIn(() => { if (!change.isPending) change.mutate(!on); })}
      style={[{ minWidth: 118 }, style]}
    />
  );
}
