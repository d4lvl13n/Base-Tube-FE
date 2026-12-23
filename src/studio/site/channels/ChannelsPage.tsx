import React from 'react';
import { Plus } from 'lucide-react';
import { useChannels } from '../../../hooks/useChannels';
import type { ChannelSortOption } from '../../../types/channel';
import { site } from '../../copy/site';
import { CREATE_CHANNEL } from '../../hub/entry';
import { ButtonLink, cn, EmptyState, floatingItem, LoadError, TabPanel, Tabs } from '../../ui';
import { useUrlState } from '../../useUrlState';
import { toTop } from '../scroll';
import { useBarPlace } from '../useBarPlace';
import { once } from '../video';
import { Instead, WallEnd } from '../wall/WallEnd';
import { ChannelWall, ChannelWallSkeleton, NextChannels, type ChannelFact } from './ChannelWall';

const words = site.channels;
const PAGE = 24;
/** Not `last_video_at`: the server writes it when a channel is opened and never again. */
type Sort = keyof typeof words.sorts & ChannelSortOption;
const SORTS = Object.keys(words.sorts) as Sort[];
const FACTS: Record<Sort, ChannelFact> = { subscribers_count: 'subscribers', createdAt: 'joined' };

/** Every channel of Base.Tube, on its own picture. The bar changes their order. */
export default function ChannelsPage() {
  const [sort, setSort] = useUrlState<Sort>('sort', SORTS[0], SORTS);
  const place = useBarPlace();
  return (
    <div className="pb-24">
      <h1 className="sr-only">{words.title}</h1>
      <Tabs
        floating
        label={words.sort}
        value={sort}
        onChange={(next) => { setSort(next); toTop(); }}
        items={SORTS.map((value) => ({ value, label: words.sorts[value] }))}
        listClassName={cn('max-sm:flex-row', place)}
        aside={<ButtonLink to={CREATE_CHANNEL} className={cn(floatingItem, 'max-sm:w-11 max-sm:px-0')}><Plus aria-hidden="true" /><span className="max-sm:sr-only">{words.create}</span></ButtonLink>}
      >
        {SORTS.map((value) => <TabPanel key={value} value={value}><Channels sort={value} /></TabPanel>)}
      </Tabs>
    </div>
  );
}

function Channels({ sort }: { sort: Sort }) {
  const { data, isPending, isFetching, isFetchingNextPage, isFetchNextPageError, hasNextPage, fetchNextPage, refetch } = useChannels({ sort, limit: PAGE });
  if (isPending) return <ChannelWallSkeleton />;
  if (!data) return <Instead><LoadError retrying={isFetching} onRetry={() => void refetch()}>{words.failed}</LoadError></Instead>;
  const channels = once(data.pages.flatMap((page) => page.channels ?? []));
  if (!channels.length) return <Instead><EmptyState title={words.none} /></Instead>;
  return (
    <>
      <ChannelWall channels={channels} fact={FACTS[sort]} />
      <WallEnd hasMore={hasNextPage} loading={isFetchingNextPage} failed={isFetchNextPageError} error={words.moreFailed} onMore={() => void fetchNextPage()}><NextChannels /></WallEnd>
    </>
  );
}
