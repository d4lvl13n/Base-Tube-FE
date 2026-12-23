import React from 'react';
import { useContentPrefetch } from '../../../hooks/useContentPrefetch';
import type { Pass } from '../../../types/pass';
import { site } from '../../copy/site';
import { passImage, publicPassPath } from '../../pass';
import { timeAgo } from '../../time';
import { Avatar, cn, Skeleton } from '../../ui';
import { coverOf, formatDuration } from '../../video';
import { several } from '../Grid';
import { faceOf, publishedOn, videoAddress, type SiteVideo } from '../video';
import { ChannelName } from '../VideoCard';
import { CYCLE, wallOf } from './places';
import { Tile, wallInset, wallLines } from './Tile';

const videoLines = cn(wallLines, 'sm:grid-cols-2 lg:grid-cols-4');
const passLines = cn(wallLines, 'grid-cols-2 max-sm:p-1 md:grid-cols-3 lg:grid-cols-5');
const largeTile = 'sm:col-span-2 lg:row-span-2 lg:aspect-auto';
/** A few pictures share the whole width, rather than stand in a corner of it. */
const FEW: Record<number, string> = { 1: 'lg:grid-cols-2', 2: 'lg:grid-cols-2', 3: 'lg:grid-cols-3' };

export interface VideoWallProps<T extends SiteVideo> {
  videos: readonly T[];
  /** What the order is made of is worth reading: how many watched, or how old. */
  fact: 'views' | 'age';
  /** Off on the channel's own page. */
  withChannel?: boolean;
  /** On a sheet with margins of its own. */
  inset?: boolean;
  /** The title as it is to be read: the words found in it, marked. */
  titleOf?: (video: T) => React.ReactNode;
  /** One more line, when there is something to say. */
  lineOf?: (video: T) => React.ReactNode;
}

export function VideoWall<T extends SiteVideo>({ videos, fact, withChannel = true, inset = false, titleOf, lineOf }: VideoWallProps<T>) {
  const prefetch = useContentPrefetch();
  return (
    <div {...prefetch} className={cn(videoLines, FEW[videos.length], inset && wallInset)}>
      {wallOf(videos, (video) => Boolean(coverOf(video))).map(({ item: video, large }, index) => {
        const { channel } = video;
        const date = publishedOn(video);
        const length = video.duration ?? 0;
        const watched = video.views_count ?? 0;
        const said = fact === 'views' ? watched > 0 && site.views(watched) : date && timeAgo(date);
        return (
          <Tile
            key={video.id}
            to={videoAddress(video)}
            title={titleOf?.(video) || video.title || site.untitled}
            image={coverOf(video)}
            // On the channel's own page, its face on every video would say nothing.
            fallback={!withChannel ? <></> : channel && <Avatar src={faceOf(channel)} name={channel.name} className={cn('absolute left-3.5 top-3.5 size-10 text-ui', large && 'lg:left-5 lg:top-5 lg:size-16 lg:text-heading')} />}
            large={large}
            eager={index < CYCLE / 2}
            className={cn('aspect-video', large && largeTile)}
          >
            {lineOf?.(video)}
            <div className="mt-1 flex items-center gap-3 text-ui-sm tabular-nums text-st-fg-2">
              {withChannel && channel && <ChannelName channel={channel} className="mr-auto min-w-0" />}
              {said && <span className="shrink-0">{said}</span>}
              {length > 0 && <span className="shrink-0">{formatDuration(length)}</span>}
            </div>
          </Tile>
        );
      })}
    </div>
  );
}

export const PassWall = ({ passes, inset = false }: { passes: readonly Pass[]; inset?: boolean }) => (
  <div className={cn(passLines, inset && cn(wallInset, 'max-sm:p-0'))}>
    {passes.map((pass, index) => (
      <Tile key={pass.id} to={publicPassPath(pass)} title={pass.title || site.pass.untitled} image={passImage(pass)} eager={index < 5} className="aspect-[4/5] max-sm:rounded-lg">
        <p className="mt-1 text-ui font-medium tabular-nums text-st-fg">{pass.formatted_price}</p>
      </Tile>
    ))}
  </div>
);

/** The same places, before the pictures are known. */
export const WallSkeleton = ({ of, inset = false }: { of: 'videos' | 'passes'; inset?: boolean }) => (
  <div aria-hidden="true" className={cn(of === 'videos' ? videoLines : passLines, inset && wallInset)}>
    {several(of === 'videos' ? CYCLE : 10, (index) => <Skeleton className={of === 'passes' ? 'aspect-[4/5] rounded-lg' : cn('aspect-video rounded-none sm:rounded-lg', (index === 0 || index === 11) && largeTile)} />)}
  </div>
);

/** One more line of the wall, while it comes. */
export const NextVideos = ({ inset = false }: { inset?: boolean }) => (
  <div aria-hidden="true" className={cn(videoLines, 'pt-0 max-sm:pt-1', inset && cn(wallInset, 'pt-1 sm:pt-1.5'))}>{several(4, () => <Skeleton className="aspect-video rounded-none sm:rounded-lg" />)}</div>
);
