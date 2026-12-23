import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useContentPrefetch } from '../../../hooks/useContentPrefetch';
import type { Channel } from '../../../types/channel';
import { descriptionToPreview } from '../../../utils/descriptionText';
import { site } from '../../copy/site';
import { timeAgo } from '../../time';
import { Avatar, cn, Skeleton } from '../../ui';
import { several } from '../Grid';
import { channelAddress, faceOf } from '../video';
import { cardLink } from '../VideoCard';
import { TileShade, wallLines } from '../wall/Tile';

const lines = cn(wallLines, 'sm:grid-cols-2 lg:grid-cols-3');
const tile = 'aspect-[2/1]';
const firstTile = 'sm:col-span-2 lg:row-span-2 lg:aspect-auto';

/** What the order is made of is said under the name. */
export type ChannelFact = 'subscribers' | 'joined';

const factsOf = ({ subscribers_count: subscribers = 0, videos_count: videos = 0, createdAt }: Channel, fact: ChannelFact): string[] => {
  if (fact === 'joined') return createdAt ? [site.joined(timeAgo(createdAt))] : [];
  return [subscribers > 0 && site.subscribers(subscribers), videos > 0 && site.videos(videos)].filter(Boolean) as string[];
};

/**
 * What stands behind a channel's name: its wide image. Without one, the face of its owner, out of
 * focus and as large as the place. Without a face, a plain surface.
 */
export function ChannelGround({ src, face, eager = false, className }: { src?: string | null; face?: string | null; eager?: boolean; className?: string }) {
  const [failed, setFailed] = useState<readonly string[]>([]);
  const image = [src, face].find((address) => address && !failed.includes(address));
  return (
    <span aria-hidden="true" className={cn('block overflow-hidden bg-st-raised', className)}>
      {image && <img key={image} src={image} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} onError={() => setFailed((before) => [...before, image])} className={cn('size-full object-cover', image !== src && 'scale-125 opacity-60 blur-2xl')} />}
    </span>
  );
}

/** One channel: its picture, its face and its name. What it is about comes when it is pointed at. */
function ChannelTile({ channel, fact, large, eager }: { channel: Channel; fact: ChannelFact; large: boolean; eager: boolean }) {
  const about = descriptionToPreview(channel.description);
  const face = faceOf({ ...channel, channel_image_url: null });
  return (
    <article className={cn('group relative isolate min-w-0 overflow-hidden bg-st-well sm:rounded-lg', tile, large && firstTile)}>
      <ChannelGround src={channel.channel_image_url} face={face} eager={eager} className="absolute inset-0" />
      <TileShade large={large} reads={Boolean(about)} />
      <div className={cn('absolute inset-x-0 bottom-0 flex items-end gap-3.5 p-4', large && 'lg:gap-5 lg:p-6')}>
        <Avatar src={face} name={channel.name} className={cn('size-14 text-heading', large && 'lg:size-24 lg:text-hero')} />
        <div className="min-w-0 flex-1">
          <h2 className={cn('truncate font-semibold text-st-fg', large ? 'text-heading lg:text-hero' : 'text-heading')}><Link to={channelAddress(channel)} className={cardLink}>{channel.name}</Link></h2>
          {about && (
            <div aria-hidden="true" className="grid grid-rows-[0fr] opacity-0 transition-[grid-template-rows,opacity] duration-200 ease-st-out group-focus-within:grid-rows-[1fr] group-focus-within:opacity-100 group-hover:grid-rows-[1fr] group-hover:opacity-100 coarse:hidden">
              <p className="min-h-0 overflow-hidden"><span className="line-clamp-2 pt-1 text-ui-sm text-st-fg-2">{about}</span></p>
            </div>
          )}
          <p className="mt-1 flex min-h-5 flex-wrap gap-x-3 text-ui-sm tabular-nums text-st-fg-2">{factsOf(channel, fact).map((said) => <span key={said}>{said}</span>)}</p>
        </div>
      </div>
    </article>
  );
}

/** The channels on their own pictures, from edge to edge. The first one of the order is the large one. */
export function ChannelWall({ channels, fact }: { channels: readonly Channel[]; fact: ChannelFact }) {
  const prefetch = useContentPrefetch();
  // One large picture needs two others beside it.
  const lead = channels.length > 2;
  return (
    <div {...prefetch} className={cn(lines, !lead && 'lg:grid-cols-2')}>
      {channels.map((channel, index) => <ChannelTile key={channel.id} channel={channel} fact={fact} large={lead && index === 0} eager={index < 6} />)}
    </div>
  );
}

export const ChannelWallSkeleton = () => (
  <div aria-hidden="true" className={lines}>{several(9, (index) => <Skeleton className={cn(tile, 'rounded-none sm:rounded-lg', index === 0 && firstTile)} />)}</div>
);

/** One more line, while it comes. */
export const NextChannels = () => (
  <div aria-hidden="true" className={cn(lines, 'pt-0 max-sm:pt-1')}>{several(3, () => <Skeleton className={cn(tile, 'rounded-none sm:rounded-lg')} />)}</div>
);
