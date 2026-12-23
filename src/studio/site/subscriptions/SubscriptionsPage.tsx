import React from 'react';
import { useSubscribedChannels } from '../../../hooks/useSubscribedChannels';
import { site } from '../../copy/site';
import { ButtonLink, EmptyState, LoadError } from '../../ui';
import { ChannelWall, ChannelWallSkeleton, NextChannels } from '../channels/ChannelWall';
import { CHANNELS } from '../nav';
import { once } from '../video';
import { Instead, WallEnd } from '../wall/WallEnd';

const words = site.subscriptions;

/** The channels the person follows, each one on its own picture. */
export default function SubscriptionsPage() {
  return (
    <div className="pb-10">
      <h1 className="sr-only">{words.title}</h1>
      <Subscriptions />
    </div>
  );
}

function Subscriptions() {
  const { data, isPending, isFetching, isFetchingNextPage, isFetchNextPageError, hasNextPage, fetchNextPage, refetch } = useSubscribedChannels();
  if (isPending) return <ChannelWallSkeleton />;
  if (!data) return <Instead><LoadError retrying={isFetching} onRetry={() => void refetch()}>{words.failed}</LoadError></Instead>;
  const channels = once(data.pages.flatMap((page) => page.data));
  if (!channels.length) return <Instead><EmptyState title={words.none} action={<ButtonLink variant="solid" to={CHANNELS}>{words.find}</ButtonLink>} /></Instead>;
  return (
    <>
      <ChannelWall channels={channels} fact="subscribers" />
      <WallEnd hasMore={hasNextPage} loading={isFetchingNextPage} failed={isFetchNextPageError} error={words.moreFailed} onMore={() => void fetchNextPage()}><NextChannels /></WallEnd>
    </>
  );
}
