import React, { useDeferredValue, useState } from 'react';
import type { Channel } from '../../../types/channel';
import { common } from '../../copy/common';
import { hub } from '../../copy/hub';
import { hubAnalytics } from '../../copy/hubAnalytics';
import { Button, ButtonLink, EmptyState, LoadError, SearchInput, Select, Table, Working } from '../../ui';
import { ADD_VIDEOS } from '../nav';
import { useVideoListAddress, VIDEO_SORTS, type VideoPeriod, type VideoSort } from './address';
import { Previous } from './parts';
import { useVideoNumbers } from './useVideoNumbers';
import { videoColumns } from './videoColumns';

const words = hubAnalytics.videos;
/** A screenful. */
const ROWS = 20;

export interface VideosViewProps {
  channel: Channel;
  period: VideoPeriod;
  openVideo: string | null;
  onOpen: (id: number) => void;
}

/** Which videos work: every video of the channel with its figures, sorted by the one that matters. */
export function VideosView({ channel, period, openVideo, onOpen }: VideosViewProps) {
  const { search, setSearch, sort, order, sortBy } = useVideoListAddress();
  const wanted = useDeferredValue(search.trim().toLowerCase());
  const [rows, setRows] = useState(ROWS);
  const { videos, reading, data, isPending, isError, isFetching, isFetchingNextPage, isPlaceholderData, hasNextPage, fetchNextPage, refetch } =
    useVideoNumbers(String(channel.id), { period, sort, order, readAll: () => wanted !== '' });

  if (data && !videos.length) return <EmptyState title={words.empty} action={<ButtonLink variant="primary" to={ADD_VIDEOS}>{hub.addVideos}</ButtonLink>} />;

  const found = wanted ? videos.filter((video) => (video.title || hubAnalytics.untitled).toLowerCase().includes(wanted)) : videos;
  const more = () => {
    setRows(rows + ROWS);
    if (hasNextPage && found.length < rows + ROWS) void fetchNextPage();
  };
  // Nothing matched, and every video was looked at.
  const noMatch = Boolean(data) && !found.length && !reading && !isPlaceholderData && !isError;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <SearchInput label={words.search} placeholder={words.search} clearLabel={common.clearSearch} value={search} onValueChange={setSearch} className="w-full sm:w-72" />
        {/* Where some of the columns to sort by are not drawn. */}
        <div className="w-full sm:w-52 xl:hidden">
          <Select aria-label={words.sort} value={sort} onChange={(event) => sortBy(event.target.value as VideoSort)}>
            {VIDEO_SORTS.map((value) => <option key={value} value={value}>{words.sorts[value]}</option>)}
          </Select>
        </div>
      </div>
      <p role="status" className="sr-only">{wanted && data && !reading && !isError && words.found(found.length)}</p>
      {(isPending || found.length > 0) && (
        <Previous shown={isPlaceholderData}>
          <Table
            label={words.list}
            columns={videoColumns(sort)}
            rows={found.slice(0, rows)}
            rowKey={(video) => String(video.id)}
            onOpen={(video) => onOpen(video.id)}
            current={(video) => String(video.id) === openVideo}
            sort={{ by: sort, direction: order }}
            onSort={(by) => sortBy(by as VideoSort)}
            loading={isPending ? 8 : 0}
          />
        </Previous>
      )}
      {noMatch && <EmptyState title={words.noMatch} action={<Button onClick={() => setSearch('')}>{words.showAll}</Button>} />}
      <div className="mt-6 flex flex-wrap justify-center gap-2 empty:hidden">
        {isError ? <LoadError className="w-full" retrying={isFetching} onRetry={() => void (data ? fetchNextPage() : refetch())}>{words.failed}</LoadError>
          : reading ? <Working>{words.looking}</Working>
          : (found.length > rows || hasNextPage) && <Button loading={isFetchingNextPage} onClick={more}>{common.showMore}</Button>}
      </div>
    </>
  );
}
