import React, { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { SearchHighlight, SearchResult, SearchSuggestChannel } from '@basetube/api';
import { SEARCH_PAGE_SIZE, useVideoSearch } from '../../../hooks/useSearch';
import { useSearchSuggest } from '../../../hooks/useSearchSuggest';
import { site } from '../../copy/site';
import { Avatar, Button, EmptyState, LoadError, TabPanel, Tabs } from '../../ui';
import { usePageTitle } from '../../usePageTitle';
import { toTop } from '../scroll';
import { useBarPlace } from '../useBarPlace';
import { channelAddress, faceOf, once } from '../video';
import { NextVideos, VideoWall, WallSkeleton } from '../wall/VideoWall';
import { WallEnd } from '../wall/WallEnd';
import { Filters } from './Filters';
import { Highlight } from './Highlight';
import { SearchTitle } from './SearchTitle';
import { hasActiveFilters, NO_FILTER, readFilters, SORTS, toSearchOptions, writeFilters, type SearchFilters } from './searchParams';

const words = site.search;
const MARK = '<mark>';

/** What a search found. Its words are the title of the page, corrected in place. All of it is in the address, so it can be sent to someone. */
export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => readFilters(params), [params]);
  const { query, sort } = filters;
  const place = useBarPlace();
  usePageTitle(query ? words.results(query) : words.title, site.product);
  const { suggestions } = useSearchSuggest(query);
  const { data, isPending, isFetching, isFetchingNextPage, isFetchNextPageError, hasNextPage, fetchNextPage, refetch } = useVideoSearch(toSearchOptions(filters, 1, SEARCH_PAGE_SIZE));
  const results = once(data?.pages.flatMap((page) => page.data ?? []) ?? []);
  const highlights: Record<string, SearchHighlight> = Object.assign({}, ...(data?.pages.map((page) => page.highlights ?? {}) ?? []));
  const change = (next: SearchFilters) => { setParams(writeFilters(next)); toTop(); };

  const found = () => {
    if (isPending) return <WallSkeleton of="videos" />;
    if (!data) return <LoadError className="mx-4 sm:mx-6 lg:mx-10" retrying={isFetching} onRetry={() => void refetch()}>{words.failed}</LoadError>;
    if (!results.length) return <Nothing filters={filters} titles={suggestions.titles} onChange={change} />;
    return (
      <>
        <VideoWall videos={results} fact={sort === 'newest' || !query ? 'age' : 'views'} titleOf={({ id, title }) => title && <Highlight text={highlights[id]?.title || title} />} lineOf={({ id }) => <Extract {...highlights[id]} />} />
        <WallEnd hasMore={hasNextPage} loading={isFetchingNextPage} failed={isFetchNextPageError} error={words.moreFailed} onMore={() => void fetchNextPage()}><NextVideos /></WallEnd>
      </>
    );
  };
  // Without words, no match is better than another: the server answers with the newest.
  const sorts = query ? SORTS : SORTS.filter((option) => option !== 'relevance');
  const order = query || sort !== 'relevance' ? sort : 'newest';
  return (
    <div className="pb-36">
      <h1 className="sr-only">{query ? words.results(query) : words.browse}</h1>
      <div className="px-4 pb-6 pt-6 sm:px-6 sm:pb-8 sm:pt-12 lg:px-10">
        <SearchTitle />
        {query && <Channels channels={suggestions.channels} results={results} />}
      </div>
      {/* Nothing found: nothing to put in order. */}
      {data && !results.length && !hasActiveFilters(filters) ? found() : <Tabs
        floating
        label={words.sort}
        value={order}
        onChange={(next) => change({ ...filters, sort: next })}
        items={sorts.map((value) => ({ value, label: words.sorts[value as keyof typeof words.sorts] }))}
        listClassName={place}
        aside={<Filters filters={filters} facets={data?.pages[0]?.facets} onChange={change} />}
      >
        {sorts.map((value) => <TabPanel key={value} value={value}>{value === order && found()}</TabPanel>)}
      </Tabs>}
    </div>
  );
}

/** Where the words were found, when the title does not show it. */
const Extract = ({ title, description }: SearchHighlight) => (
  description?.includes(MARK) && !title?.includes(MARK) ? <p className="mt-1 line-clamp-1 text-ui-sm text-st-fg-2"><Highlight text={description} /></p> : null
);

/** The channels that carry these words. A face is known when one of their videos was found too. */
function Channels({ channels, results }: { channels: readonly SearchSuggestChannel[]; results: readonly SearchResult[] }) {
  if (!channels.length) return null;
  const known = new Map(results.flatMap(({ channel }) => (channel ? [[channel.id, channel] as const] : [])));
  return (
    <ul aria-label={words.channels} className="mt-5 flex flex-wrap gap-x-7 gap-y-3">
      {channels.map((channel) => {
        const seen = known.get(channel.id);
        return (
          <li key={channel.id} className="min-w-0">
            <Link to={channelAddress(channel)} className="flex min-h-9 min-w-0 items-center gap-2.5 rounded-full text-ui text-st-fg-2 transition-colors duration-150 hover:text-st-fg coarse:min-h-11">
              <Avatar src={seen && faceOf(seen)} name={channel.name} className="size-9 text-ui-sm" />
              <span className="truncate">{channel.name}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Nothing found: the filters to take off when there are some, else the closest title that exists. */
function Nothing({ filters, titles, onChange }: { filters: SearchFilters; titles: readonly string[]; onChange: (filters: SearchFilters) => void }) {
  const filtered = hasActiveFilters(filters);
  const closest = titles.find((title) => title.toLowerCase() !== filters.query.trim().toLowerCase());
  return (
    <EmptyState
      title={words.none(filtered ? '' : filters.query)}
      action={filtered
        ? <Button onClick={() => onChange({ ...filters, ...NO_FILTER })}>{words.clear}</Button>
        : closest && <Button onClick={() => onChange({ ...filters, query: closest })}><span className="truncate">{words.didYouMean(closest)}</span></Button>}
    />
  );
}
