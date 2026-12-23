import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { passApi } from '../../../api/pass';
import { useChannelOverview, type ChannelVideoSort } from '../../../hooks/useChannelOverview';
import { useContentReady } from '../../../performance/useContentReady';
import type { Channel } from '../../../types/channel';
import { site } from '../../copy/site';
import { PASSES_OPEN } from '../../hub/entry';
import { timeAgo } from '../../time';
import { ButtonLink, cn, EmptyState, floatingItem, LoadError, Select, TabPanel, Tabs } from '../../ui';
import { usePageTitle } from '../../usePageTitle';
import { useUrlState } from '../../useUrlState';
import { coverOf } from '../../video';
import { CHANNELS } from '../nav';
import { RisingSheet } from '../RisingSheet';
import { backTo } from '../scroll';
import { useBarPlace } from '../useBarPlace';
import { StageDim, useRise } from '../useStage';
import { once } from '../video';
import { NextVideos, PassWall, VideoWall, WallSkeleton } from '../wall/VideoWall';
import { Instead, WallEnd } from '../wall/WallEnd';
import { Description } from '../watch/Description';
import { ChannelStage, ChannelStageSkeleton } from './ChannelStage';

const words = site.channel;
const PASSES = 24;
type Sort = keyof typeof words.sorts & ChannelVideoSort;
const SORTS = Object.keys(words.sorts) as Sort[];
const VIEWS = PASSES_OPEN ? (['videos', 'passes', 'about'] as const) : (['videos', 'about'] as const);
type View = (typeof VIEWS)[number];

type Overview = ReturnType<typeof useChannelOverview>;

/** A channel on its own picture; its videos rise over it. The bar changes what is on the sheet. */
export default function ChannelPage() {
  const { identifier = '' } = useParams<{ identifier: string }>();
  const [sort, setSort] = useUrlState<Sort>('sort', 'newest', SORTS);
  const [view, setView] = useUrlState<View>('tab', 'videos', VIEWS);
  const overview = useChannelOverview(identifier, undefined, sort);
  const { channel, error, isFetching, refetch } = overview;
  const videos = once(overview.videos);
  const stage = useRef<HTMLDivElement>(null);
  const rise = useRef<HTMLElement>(null);
  const place = useBarPlace();
  useRise(stage, rise);
  // Another order is another request: what the page is about stays while it comes.
  const [known, setKnown] = useState<{ of: string; channel: Channel; picture?: string }>();
  const picture = videos.map(coverOf).find(Boolean);
  useEffect(() => {
    if (channel) setKnown((before) => ({ of: identifier, channel, picture: before?.of === identifier ? before.picture ?? picture : picture }));
  }, [channel, identifier, picture]);
  const same = known?.of === identifier ? known : undefined;
  const shown = channel ?? same?.channel;
  usePageTitle(shown?.name, site.product);
  useContentReady('channel_content_ready', Boolean(shown));

  if (!shown && error) {
    const missing = (error as { response?: { status?: number } }).response?.status === 404;
    return (
      <Instead>
        {missing
          ? <EmptyState heading="h1" title={words.missing} action={<ButtonLink variant="solid" to={CHANNELS}>{words.toChannels}</ButtonLink>} />
          : <LoadError retrying={isFetching} onRetry={() => void refetch()}>{words.failed}</LoadError>}
      </Instead>
    );
  }
  const show = (next: View) => { setView(next); backTo(rise.current); };
  const order = (next: Sort) => { setSort(next); backTo(rise.current); };
  return (
    <div className="st-stage">
      <div ref={stage} className="sticky top-[var(--st-page-sticky)] h-[26rem] overflow-hidden bg-st-well sm:h-[clamp(24rem,60vh,38rem)]">
        {shown ? <ChannelStage key={shown.id} channel={shown} picture={same?.picture ?? picture} /> : <ChannelStageSkeleton />}
        <StageDim />
      </div>
      <RisingSheet ref={rise} label={words.views} className="scroll-mt-[var(--st-page-sticky)] pb-36 md:scroll-mt-14">
        <Tabs
          floating
          label={words.views}
          value={view}
          onChange={show}
          items={VIEWS.map((value) => ({ value, label: words[value] }))}
          listClassName={place}
          aside={view === 'videos' && videos.length > 1 && (
            <Select aria-label={words.sort} value={sort} onChange={(event) => order(event.target.value as Sort)} className={cn(floatingItem, 'w-36')}>
              {SORTS.map((option) => <option key={option} value={option}>{words.sorts[option]}</option>)}
            </Select>
          )}
        >
          <TabPanel value="videos"><Videos overview={overview} sort={sort} /></TabPanel>
          {PASSES_OPEN && <TabPanel value="passes"><Passes channel={shown} /></TabPanel>}
          <TabPanel value="about">{shown && <About channel={shown} />}</TabPanel>
        </Tabs>
      </RisingSheet>
    </div>
  );
}

function Videos({ overview, sort }: { overview: Overview; sort: Sort }) {
  const { isPending, data, isFetching, refetch, isFetchingNextPage, isFetchNextPageError, hasNextPage, fetchNextPage } = overview;
  if (isPending) return <WallSkeleton of="videos" inset />;
  if (!data) return <LoadError retrying={isFetching} onRetry={() => void refetch()}>{words.videosFailed}</LoadError>;
  const videos = once(overview.videos);
  if (!videos.length) return <EmptyState title={words.none} />;
  return (
    <>
      <VideoWall videos={videos} fact={sort === 'most_viewed' ? 'views' : 'age'} withChannel={false} inset />
      <WallEnd hasMore={hasNextPage} loading={isFetchingNextPage} failed={isFetchNextPageError} error={words.moreFailed} onMore={() => void fetchNextPage()}><NextVideos inset /></WallEnd>
    </>
  );
}

function Passes({ channel }: { channel?: Channel }) {
  const { data, isPending, isFetching, refetch } = useQuery({
    queryKey: ['channel-passes', channel?.id],
    queryFn: () => passApi.discoverPasses({ channel_id: String(channel!.id), limit: PASSES }),
    enabled: Boolean(channel),
    staleTime: 60_000,
  });
  if (isPending) return <WallSkeleton of="passes" inset />;
  if (!data) return <LoadError retrying={isFetching} onRetry={() => void refetch()}>{words.passesFailed}</LoadError>;
  if (!data.data.length) return <EmptyState title={words.noPasses} />;
  return <PassWall passes={data.data} inset />;
}

/** What the creator says of the channel, in full, and since when it is here. */
const About = ({ channel }: { channel: Channel }) => (
  <div className="mx-auto max-w-2xl py-4 sm:py-8">
    <h2 className="sr-only">{words.about}</h2>
    <Description content={channel.description} open className="mb-6 text-title font-normal leading-7" />
    {channel.createdAt && <p className="text-ui text-st-fg-3">{site.joined(timeAgo(channel.createdAt))}</p>}
  </div>
);
