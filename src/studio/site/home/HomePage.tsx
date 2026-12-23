import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { useHomeData } from '../../../hooks/useHomeData';
import { usePassDiscover } from '../../../hooks/usePass';
import { useContentReady } from '../../../performance/useContentReady';
import { site } from '../../copy/site';
import { PASSES_OPEN } from '../../hub/entry';
import { Avatar, ButtonLink, cn, LoadError, Skeleton } from '../../ui';
import { coverOf } from '../../video';
import { several } from '../Grid';
import { CHANNELS, DISCOVER } from '../nav';
import { PassTile, PassTileSkeleton } from '../PassTile';
import { Rail, RailItem } from '../Rail';
import { RisingSheet } from '../RisingSheet';
import { StageDim, useRise, useTallWindow } from '../useStage';
import { channelAddress, faceOf, once, type SiteChannel, type SiteVideo } from '../video';
import { cardGround, cardLink, VideoCard, VideoCardSkeleton } from '../VideoCard';
import { HomeStage, HomeStageSkeleton } from './HomeStage';
import { Mosaic, MOSAIC, MosaicSkeleton } from './Mosaic';

const words = site.home;
const PASSES = 8;
const FACES = 12;

/** One video on the stage, then the others rise over it: what people watch, who makes it, what is worth a look. */
export default function HomePage() {
  const { featured, trending, recommended, channels } = useHomeData();
  const stage = useRef<HTMLDivElement>(null);
  const rise = useRef<HTMLElement>(null);
  const covered = useRise(stage, rise);
  const tall = useTallWindow();
  // The stage is mostly a picture: the videos that have one come first.
  const front = [...(featured.data ?? [])].sort((a, b) => Number(Boolean(coverOf(b))) - Number(Boolean(coverOf(a)))) as SiteVideo[];
  const failed = featured.isError && !front.length;
  const empty = featured.isSuccess && !front.length;
  useContentReady('home_content_ready', front.length > 0);

  const shown = front.map(({ id }) => id);
  const popular = once(trending.data?.data ?? [], shown).slice(0, MOSAIC);
  // Said once: what is trending is not recommended again just below.
  const more = once<SiteVideo>(recommended.data?.videos ?? [], [...shown, ...popular.map(({ id }) => id)]);
  const all = (to: string) => <ButtonLink to={to} variant="ghost" size="sm">{site.all}</ButtonLink>;

  return (
    <div className="st-stage">
      <h1 className="sr-only">{words.title}</h1>
      {!failed && !empty && (
        <div ref={stage} className={cn('sticky top-[var(--st-page-sticky)] overflow-hidden bg-st-well', tall ? 'h-[min(calc(var(--st-page-height)-6rem),calc(56.25vw+25rem))]' : 'h-[calc(var(--st-page-height)-5.5rem)]')}>
          {front.length ? <HomeStage videos={front} tall={tall} covered={covered} /> : <HomeStageSkeleton />}
          <StageDim />
        </div>
      )}
      <RisingSheet ref={rise} label={words.more}>
        {failed && <LoadError className="mb-12 md:mt-14" retrying={featured.isFetching} onRetry={() => void featured.refetch()}>{words.featuredFailed}</LoadError>}
        <div className="space-y-14">
          <Part source={trending} empty={!popular.length} error={words.trendingFailed} title={words.trending} skeleton={<MosaicSkeleton />}>
            <section aria-label={words.trending}>
              <header className="mb-4 flex min-h-9 items-center justify-between gap-4"><h2 className="text-heading font-semibold text-st-fg">{words.trending}</h2>{all(DISCOVER)}</header>
              <Mosaic videos={popular} />
            </section>
          </Part>
          <Part source={channels} empty={!channels.data?.length} error={words.channelsFailed} title={words.channels} skeleton={<div className="flex gap-5 overflow-hidden">{several(8, () => <Skeleton className="size-32 shrink-0 rounded-full" />)}</div>}>
            <Rail title={words.channels} action={all(CHANNELS)}>
              {channels.data?.slice(0, FACES).map((channel) => <RailItem key={channel.id} className="w-32 sm:w-36"><Face channel={channel} /></RailItem>)}
            </Rail>
          </Part>
          {PASSES_OPEN && <Passes action={all(`${DISCOVER}?tab=passes`)} />}
          <Part source={recommended} empty={!more.length} error={words.recommendedFailed} title={words.recommended} skeleton={<div className="flex gap-5 overflow-hidden">{several(5, () => <div className="w-72 shrink-0"><VideoCardSkeleton withChannel={false} /></div>)}</div>}>
            <Rail title={words.recommended}>
              {more.map((video) => <RailItem key={video.id} className="w-64 sm:w-72"><VideoCard video={video} withFace={false} /></RailItem>)}
            </Rail>
          </Part>
          <Legal />
        </div>
      </RisingSheet>
    </div>
  );
}

function Passes({ action }: { action: React.ReactNode }) {
  const query = usePassDiscover({ limit: PASSES });
  const passes = query.data?.pages[0]?.data ?? [];
  return (
    <Part source={query} empty={!passes.length} error={site.discover.passesFailed} title={words.passes} skeleton={<div className="flex gap-5 overflow-hidden">{several(5, () => <div className="w-60 shrink-0"><PassTileSkeleton /></div>)}</div>}>
      <Rail title={words.passes} action={action}>{passes.map((pass) => <RailItem key={pass.id} className="w-56 sm:w-60"><PassTile pass={pass} poster /></RailItem>)}</Rail>
    </Part>
  );
}

interface PartProps {
  title: string;
  source: { isPending: boolean; isError: boolean; isFetching: boolean; refetch: () => unknown };
  error: string;
  empty: boolean;
  skeleton: React.ReactNode;
  children: React.ReactElement;
}

/** A part of the page: its place while it loads, and nothing when there is nothing to show. */
function Part({ title, source, error, empty, skeleton, children }: PartProps) {
  if (source.isPending) return <section aria-label={title} aria-busy="true"><h2 className="mb-4 flex min-h-9 items-center text-heading font-semibold text-st-fg">{title}</h2>{skeleton}</section>;
  if (!empty) return children;
  return source.isError ? <LoadError retrying={source.isFetching} onRetry={() => void source.refetch()}>{error}</LoadError> : null;
}

/** A channel is first the person behind it. */
function Face({ channel }: { channel: SiteChannel }) {
  return (
    <article className={cn('flex flex-col items-center px-1 pb-1 text-center', cardGround)}>
      <Avatar src={faceOf(channel)} name={channel.name} className="aspect-square h-auto w-full text-hero" />
      <h3 className="mt-3 w-full truncate text-ui font-medium text-st-fg"><Link to={channelAddress(channel)} className={cn('rounded-sm', cardLink)}>{channel.name}</Link></h3>
      <p className="w-full truncate text-ui-sm tabular-nums text-st-fg-3">{site.subscribers(channel.subscribers_count ?? 0)}</p>
    </article>
  );
}

/** Google asks for a link to the privacy policy on the home page before it lets people sign in with it. */
function Legal() {
  const { label, privacy, terms, refunds } = site.legal;
  return (
    <nav aria-label={label} className="flex flex-wrap gap-x-5 gap-y-2 text-ui-xs text-st-fg-3">
      {([['/privacy', privacy], ['/terms', terms], ['/refund', refunds]] as const).map(([to, name]) => <Link key={to} to={to} className="rounded transition-colors duration-150 hover:text-st-fg coarse:py-2.5">{name}</Link>)}
    </nav>
  );
}
