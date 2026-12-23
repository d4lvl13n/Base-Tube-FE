import React from 'react';
import { Link } from 'react-router-dom';
import { useContentPrefetch } from '../../../hooks/useContentPrefetch';
import { descriptionToPreview } from '../../../utils/descriptionText';
import { site } from '../../copy/site';
import { Avatar, cn, Skeleton } from '../../ui';
import { faceOf, videoAddress, type SiteVideo } from '../video';
import { cardGround, cardLink, ChannelName, VideoCard, VideoCardSkeleton, VideoFacts, VideoThumb } from '../VideoCard';

/** One large and four small. */
export const MOSAIC = 5;
const layout = 'grid grid-cols-2 gap-x-5 gap-y-8 lg:grid-cols-4';
const large = 'col-span-2 lg:row-span-2';

/** The first video counts for four: what people watch most is seen first. */
export function Mosaic({ videos }: { videos: ReadonlyArray<SiteVideo & { description?: string | null }> }) {
  const prefetch = useContentPrefetch();
  const [first, ...others] = videos;
  if (!first) return null;
  const { channel } = first;
  return (
    <div {...prefetch} className={layout}>
      <article className={cn('min-w-0', large, cardGround)}>
        <VideoThumb video={first} className="rounded-xl" />
        <h3 className="mt-4 line-clamp-2 text-display font-semibold text-st-fg"><Link to={videoAddress(first)} className={cn('rounded-sm outline-offset-4', cardLink)}>{first.title || site.untitled}</Link></h3>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1">
          {channel && <span className="flex min-w-0 items-center gap-2"><Avatar src={faceOf(channel)} name={channel.name} className="size-6" /><ChannelName channel={channel} /></span>}
          <VideoFacts video={first} />
        </div>
        {first.description && <p className="mt-3 line-clamp-2 text-ui text-st-fg-2">{descriptionToPreview(first.description)}</p>}
      </article>
      {others.map((video) => <VideoCard key={video.id} video={video} withFace={false} />)}
    </div>
  );
}

export const MosaicSkeleton = () => (
  <div aria-hidden="true" className={layout}>
    <div className={large}><Skeleton className="aspect-video rounded-xl" /><Skeleton className="mt-4 h-7 w-4/5" /><Skeleton className="mt-3 h-4 w-2/5" /></div>
    {Array.from({ length: MOSAIC - 1 }, (_, index) => <VideoCardSkeleton key={index} withChannel={false} />)}
  </div>
);
