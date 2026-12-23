import React from 'react';
import { Link } from 'react-router-dom';
import { site } from '../copy/site';
import { timeAgo } from '../time';
import { Avatar, cn, DurationChip, Skeleton, Thumb } from '../ui';
import { coverOf } from '../video';
import { channelAddress, faceOf, publishedOn, videoAddress, type SiteVideo } from './video';

/** A video's image and length. Without an image, its channel stands for it. */
export function VideoThumb({ video, eager, className }: { video: SiteVideo; eager?: boolean; className?: string }) {
  const { channel } = video;
  return (
    <Thumb src={coverOf(video)} alt="" eager={eager} className={className} fallback={channel && <Avatar src={faceOf(channel)} name={channel.name} className="size-10 text-title" />}>
      <DurationChip seconds={video.duration ?? 0} />
    </Thumb>
  );
}

/** Two facts that help choose: how many watched it, once someone has, and how old it is. */
export function VideoFacts({ video, className }: { video: SiteVideo; className?: string }) {
  const date = publishedOn(video);
  const watched = video.views_count ?? 0;
  return (
    <p className={cn('flex flex-wrap gap-x-3 text-ui-sm tabular-nums text-st-fg-3', className)}>
      {watched > 0 && <span>{site.views(watched)}</span>}
      {date && <span>{timeAgo(date)}</span>}
    </p>
  );
}

/** The ground that lights up under a card, a little wider than it: nothing in the card moves. */
export const cardGround = 'relative isolate before:absolute before:-inset-2 before:-z-10 before:rounded-2xl before:bg-st-fill before:opacity-0 before:transition-opacity before:duration-150 before:content-[\'\'] hover:before:opacity-100';
/** Makes the whole card press its title's link. */
export const cardLink = "after:absolute after:inset-0 after:rounded-lg after:content-['']";

export interface VideoCardProps {
  video: SiteVideo;
  /** Off on the channel's own page. */
  withChannel?: boolean;
  /** Off where many cards stand close: the channel keeps its name. */
  withFace?: boolean;
  /** `h2` right under the page's title. */
  heading?: 'h2' | 'h3';
}

/** One video in a grid: all of it opens the video, its channel's name opens the channel. */
export function VideoCard({ video, withChannel = true, withFace = true, heading: Heading = 'h3' }: VideoCardProps) {
  const channel = withChannel ? video.channel : null;
  return (
    <article className={cn('min-w-0', cardGround)}>
      <VideoThumb video={video} />
      <div className="mt-3 flex gap-3">
        {channel && withFace && <Avatar src={faceOf(channel)} name={channel.name} className="mt-0.5 size-8" />}
        <div className="min-w-0 flex-1">
          <Heading className="line-clamp-2 text-ui font-medium text-st-fg">
            <Link to={videoAddress(video)} className={cn('rounded-sm outline-offset-4', cardLink)}>{video.title || site.untitled}</Link>
          </Heading>
          {channel && <ChannelName channel={channel} className="mt-1" />}
          <VideoFacts video={video} className="mt-0.5" />
        </div>
      </div>
    </article>
  );
}

/** The channel's name inside a card that opens something else: it stands above the card's own link. */
export function ChannelName({ channel, className }: { channel: NonNullable<SiteVideo['channel']>; className?: string }) {
  return (
    <p className={cn('truncate text-ui-sm text-st-fg-2', className)}>
      <Link to={channelAddress(channel)} className="relative z-10 rounded-sm transition-colors duration-150 hover:text-st-fg">{channel.name}</Link>
    </p>
  );
}

export function VideoCardSkeleton({ withChannel = true }: { withChannel?: boolean }) {
  return (
    <div aria-hidden="true" className="min-w-0">
      <Skeleton className="aspect-video rounded-lg" />
      <div className="mt-3 flex gap-3">
        {withChannel && <Skeleton className="mt-0.5 size-8 shrink-0 rounded-full" />}
        <div className="flex-1 space-y-2"><Skeleton className="h-4 w-4/5" /><Skeleton className="h-3 w-2/5" /></div>
      </div>
    </div>
  );
}
