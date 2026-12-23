import React from 'react';
import type { Channel } from '../../../types/channel';
import { site } from '../../copy/site';
import { Avatar, buttonClass, FacebookLogo, InstagramLogo, Skeleton, Tooltip, XLogo } from '../../ui';
import { SubscribeButton } from '../SubscribeButton';
import { faceOf } from '../video';
import { ChannelGround } from './ChannelWall';

const words = site.channel;

const PLACES = [
  { key: 'twitter_link', name: 'X', logo: <XLogo /> },
  { key: 'instagram_link', name: 'Instagram', logo: <InstagramLogo /> },
  { key: 'facebook_link', name: 'Facebook', logo: <FacebookLogo /> },
] as const;
/** Written by the creator: only a web address is ever opened. */
const webAddress = (link?: string | null) => (link && /^https?:\/\//i.test(link) ? link : undefined);

/** The channel on its own picture, as wide as the window: who it is, and how to follow it. */
export function ChannelStage({ channel, picture }: { channel: Channel; /** In place of a wide image it does not have. */ picture?: string }) {
  const { name, handle, subscribers_count: subscribers = 0, videos_count: videos = 0 } = channel;
  const face = faceOf({ ...channel, channel_image_url: null });
  const places = PLACES.flatMap(({ key, ...place }) => { const to = webAddress(channel[key]); return to ? [{ ...place, to }] : []; });
  return (
    <header className="absolute inset-0">
      <ChannelGround src={channel.channel_image_url || picture} face={face} eager className="absolute inset-0" />
      <span aria-hidden="true" className="st-shade absolute inset-x-0 bottom-0 h-full" />
      <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-x-10 gap-y-5 px-4 pb-7 sm:px-6 sm:pb-9 lg:px-10">
        <div className="flex min-w-0 items-end gap-6 max-sm:flex-col max-sm:items-start max-sm:gap-4">
          <Avatar src={face} name={name} className="size-20 text-hero sm:size-28" />
          <div className="min-w-0 max-w-4xl">
            <h1 className="line-clamp-2 break-words text-stage font-semibold text-st-fg">{name}</h1>
            <p className="mt-2.5 flex flex-wrap gap-x-4 text-ui tabular-nums text-st-fg-2">
              {handle && <span className="min-w-0 truncate">@{handle}</span>}
              {subscribers > 0 && <span>{site.subscribers(subscribers)}</span>}
              {videos > 0 && <span>{site.videos(videos)}</span>}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <SubscribeButton channel={channel} size="lg" />
          {places.length > 0 && (
            <ul aria-label={words.links(name)} className="flex">
              {places.map(({ name: place, logo, to }) => (
                <li key={place}><Tooltip label={place}><a href={to} target="_blank" rel="noopener noreferrer" aria-label={words.on(name, place)} className={buttonClass({ variant: 'ghost', size: 'lg' }, 'w-11 px-0 text-st-fg')}>{logo}</a></Tooltip></li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </header>
  );
}

export const ChannelStageSkeleton = () => (
  <div aria-hidden="true" className="absolute inset-0">
    <Skeleton className="absolute inset-0 rounded-none" />
    <div className="absolute bottom-9 left-4 flex items-end gap-6 sm:left-6 lg:left-10"><Skeleton className="size-20 rounded-full sm:size-28" /><div className="space-y-3"><Skeleton className="h-12 w-56 sm:w-80" /><Skeleton className="h-4 w-40" /></div></div>
  </div>
);
