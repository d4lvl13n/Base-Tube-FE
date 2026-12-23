import React from 'react';
import { Check } from 'lucide-react';
import { useChannelSubscription } from '../../hooks/useChannelSubscription';
import { useSignedInAction } from '../../hooks/useSignedInAction';
import type { Channel } from '../../types/channel';
import { site } from '../copy/site';
import { Button, ButtonLink, toast, type ButtonSize } from '../ui';

const words = site.subscribe;

/** Follow a channel, or stop: stopping can be undone at once, so it asks nothing. The owner manages it instead. */
export function SubscribeButton({ channel, size }: { channel: Pick<Channel, 'id' | 'name' | 'isOwner' | 'isSubscribed'>; size?: ButtonSize }) {
  const { subscribe, unsubscribe, isLoading } = useChannelSubscription();
  const whenSignedIn = useSignedInAction();
  const { id, name, isOwner, isSubscribed } = channel;
  if (isOwner) return <ButtonLink size={size} to={`/creator-hub/channels/${id}`}>{site.channel.manage}</ButtonLink>;

  const failed = () => { toast.error(words.failed); };
  const start = () => subscribe.mutateAsync(id).catch(failed);
  const stop = () => unsubscribe.mutateAsync(id).then(() => { toast(words.stopped(name), { action: { label: words.undo, onClick: () => void start() } }); }, failed);
  return (
    <Button size={size} variant={isSubscribed ? 'secondary' : 'solid'} loading={isLoading} aria-label={isSubscribed ? words.stop(name) : words.to(name)} onClick={() => whenSignedIn(() => void (isSubscribed ? stop() : start()))} className="min-w-[7.75rem]">
      {isSubscribed && <Check aria-hidden="true" className="text-st-fg-3" />}{isSubscribed ? words.done : words.action}
    </Button>
  );
}
