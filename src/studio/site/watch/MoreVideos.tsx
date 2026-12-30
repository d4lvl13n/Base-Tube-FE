import React from 'react';
import { useDiscoveryFeed } from '../../../hooks/useDiscoveryFeed';
import type { Channel } from '../../../types/channel';
import type { Video } from '../../../types/video';
import { watch } from '../../copy/watch';
import { LoadError } from '../../ui';
import { Grid, More, several } from '../Grid';
import { once } from '../video';
import { VideoCard, VideoCardSkeleton } from '../VideoCard';

const words = watch.next;
const LINE = 5;

/** The other videos, which rise over the one playing: the same channel first, then what people watch. */
export function MoreVideos({ videoId, channel, siblings }: { /** The one playing, when it is one of the site's. */ videoId?: number; channel?: Pick<Channel, 'name'>; siblings: readonly Video[] }) {
  const { data, isPending, isFetching, isFetchingNextPage, isFetchNextPageError, hasNextPage, fetchNextPage, refetch } = useDiscoveryFeed({ sort: 'trending', timeFrame: 'all', limit: 24 });
  const playing = videoId === undefined ? [] : [videoId];
  const same = once(siblings, playing).slice(0, LINE);
  const others = once(data?.pages.flatMap((page) => page.data) ?? [], [...playing, ...same.map(({ id }) => id)]);
  return (
    <div className="space-y-12">
      {channel && same.length > 0 && (
        <section>
          <h2 className="mb-4 truncate text-heading font-semibold text-st-fg">{words.sameChannel(channel.name)}</h2>
          <Grid>{same.map((video) => <VideoCard key={video.id} video={video} withChannel={false} />)}</Grid>
        </section>
      )}
      {(isPending || !data || others.length > 0) && (
        <section>
          <h2 className="mb-4 text-heading font-semibold text-st-fg">{words.others}</h2>
          {!data && !isPending ? <LoadError retrying={isFetching} onRetry={() => void refetch()}>{words.failed}</LoadError> : (
            <>
              <Grid>{isPending ? several(8, () => <VideoCardSkeleton />) : others.map((video) => <VideoCard key={video.id} video={video} />)}</Grid>
              <More hasMore={hasNextPage} loading={isFetchingNextPage} failed={isFetchNextPageError} error={words.failed} onMore={() => void fetchNextPage()} />
            </>
          )}
        </section>
      )}
    </div>
  );
}
