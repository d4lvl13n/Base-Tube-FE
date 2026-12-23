import React from 'react';
import { useDiscoveryFeed } from '../../../hooks/useDiscoveryFeed';
import { usePassDiscover } from '../../../hooks/usePass';
import type { TimeFrame } from '../../../types/discovery';
import { site } from '../../copy/site';
import { PASSES_OPEN } from '../../hub/entry';
import { Button, cn, EmptyState, floatingItem, LoadError, Select, TabPanel, Tabs } from '../../ui';
import { useUrlState } from '../../useUrlState';
import { toTop } from '../scroll';
import { useBarPlace } from '../useBarPlace';
import { once } from '../video';
import { CYCLE } from '../wall/places';
import { NextVideos, PassWall, VideoWall, WallSkeleton } from '../wall/VideoWall';
import { Instead, WallEnd } from '../wall/WallEnd';

const words = site.discover;
/** Whole lines of the wall each time. */
const VIDEOS = CYCLE * 2;
const PASSES = 20;

const VIEWS = PASSES_OPEN ? (['trending', 'latest', 'popular', 'passes'] as const) : (['trending', 'latest', 'popular'] as const);
type View = (typeof VIEWS)[number];
type VideoView = Exclude<View, 'passes'>;
const PERIODS = ['today', 'week', 'month', 'all'] as const satisfies readonly TimeFrame[];

/** A wall of pictures, from edge to edge. The bar that floats over it changes what hangs there. */
export default function DiscoverPage() {
  const [view, setView] = useUrlState<View>('tab', 'trending', VIEWS);
  const [period, setPeriod] = useUrlState<TimeFrame>('period', 'all', PERIODS);
  const place = useBarPlace();
  const show = (next: View) => { setView(next); toTop(); };
  const showPeriod = (next: TimeFrame) => { setPeriod(next); toTop(); };
  return (
    <div className="pb-24 max-lg:pb-36">
      <h1 className="sr-only">{words.title}</h1>
      <Tabs
        floating
        label={words.title}
        value={view}
        onChange={show}
        items={VIEWS.map((value) => ({ value, label: words.tabs[value] }))}
        listClassName={place}
        aside={view === 'popular' && (
          <Select aria-label={words.period} value={period} onChange={(event) => showPeriod(event.target.value as TimeFrame)} className={cn(floatingItem, 'w-36')}>
            {PERIODS.map((option) => <option key={option} value={option}>{words.periods[option]}</option>)}
          </Select>
        )}
      >
        {VIEWS.map((value) => (
          <TabPanel key={value} value={value}>
            {value === 'passes' ? <Passes /> : <Videos sort={value} period={value === 'popular' ? period : 'all'} onAllTime={() => showPeriod('all')} />}
          </TabPanel>
        ))}
      </Tabs>
    </div>
  );
}

function Videos({ sort, period, onAllTime }: { sort: VideoView; period: TimeFrame; onAllTime: () => void }) {
  const { data, isPending, isFetching, isFetchingNextPage, isFetchNextPageError, hasNextPage, fetchNextPage, refetch } = useDiscoveryFeed({ sort, timeFrame: period, limit: VIDEOS });
  if (isPending) return <WallSkeleton of="videos" />;
  if (!data) return <Instead><LoadError retrying={isFetching} onRetry={() => void refetch()}>{words.failed}</LoadError></Instead>;
  const videos = once(data.pages.flatMap((page) => page.data));
  if (!videos.length) return <Instead>{period === 'all' ? <EmptyState title={words.none} /> : <EmptyState title={words.nonePeriod} action={<Button onClick={onAllTime}>{words.showAllTime}</Button>} />}</Instead>;
  return (
    <>
      <VideoWall videos={videos} fact={sort === 'latest' ? 'age' : 'views'} />
      <WallEnd hasMore={hasNextPage} loading={isFetchingNextPage} failed={isFetchNextPageError} error={words.moreFailed} onMore={() => void fetchNextPage()}><NextVideos /></WallEnd>
    </>
  );
}

function Passes() {
  const { data, isPending, isFetching, isFetchingNextPage, isFetchNextPageError, hasNextPage, fetchNextPage, refetch } = usePassDiscover({ limit: PASSES });
  if (isPending) return <WallSkeleton of="passes" />;
  if (!data) return <Instead><LoadError retrying={isFetching} onRetry={() => void refetch()}>{words.passesFailed}</LoadError></Instead>;
  const passes = once(data.pages.flatMap((page) => page.data));
  if (!passes.length) return <Instead><EmptyState title={words.noPasses} /></Instead>;
  return (
    <>
      <PassWall passes={passes} />
      <WallEnd hasMore={hasNextPage} loading={isFetchingNextPage} failed={isFetchNextPageError} error={words.passesFailed} onMore={() => void fetchNextPage()}><NextVideos /></WallEnd>
    </>
  );
}
