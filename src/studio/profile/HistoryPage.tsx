import React, { useMemo, useState } from 'react';
import { useWatchHistory } from '../../hooks/useProfileData';
import type { WatchHistoryEntry } from '../../types/history';
import { common } from '../copy/common';
import { profile } from '../copy/profile';
import { PageArea } from '../shell/AppFrame';
import { timeAgo } from '../time';
import { Button, ButtonLink, EmptyState, LinkRow, LiveSearch, LoadError, Page, PageHeader, Skeleton, Thumb } from '../ui';
import { useUrlState } from '../useUrlState';

const text = profile.history;
const SCREENFUL = 20;

type Watched = WatchHistoryEntry & { video: NonNullable<WatchHistoryEntry['video']> };

/** Each video once, at its last view. A deleted video opens nothing: it is left out. */
export function lastViews(entries: readonly WatchHistoryEntry[]): Watched[] {
  const seen = new Set<number>();
  return entries.filter((entry): entry is Watched => {
    if (!entry.video || seen.has(entry.video.id)) return false;
    seen.add(entry.video.id);
    return true;
  });
}

/** What the person watched, the latest first: a row opens the video. */
export default function HistoryPage() {
  const { data, isPending, isFetching, refetch } = useWatchHistory();
  const [search, setSearch] = useUrlState<string>('q', '');
  const [count, setCount] = useState(SCREENFUL);
  const videos = useMemo(() => data && lastViews(data), [data]);
  const words = search.trim().toLowerCase();
  const found = videos?.filter(({ video }) => `${video.title ?? ''} ${video.channel?.name ?? ''}`.toLowerCase().includes(words)) ?? [];

  const list = () => {
    if (isPending) {
      return (
        <div aria-hidden="true">
          {Array.from({ length: 8 }, (_, row) => (
            <div key={row} className="flex items-center gap-3 px-3 py-2">
              <Skeleton className="h-[4.5rem] w-32 shrink-0 rounded-lg" />
              <div className="flex-1 space-y-2"><Skeleton className="h-4 w-2/5" /><Skeleton className="h-3 w-1/4" /></div>
            </div>
          ))}
        </div>
      );
    }
    if (!videos) return <LoadError className="mx-3" retrying={isFetching} onRetry={() => void refetch()}>{text.failed}</LoadError>;
    if (!videos.length) return <EmptyState title={text.none} action={<ButtonLink variant="solid" to="/discover">{text.discover}</ButtonLink>} />;
    if (!found.length) return <EmptyState title={text.noMatch} action={<Button onClick={() => setSearch('')}>{text.showAll}</Button>} />;
    return (
      <>
        <ul>
          {found.slice(0, count).map(({ id, video, createdAt }) => (
            <li key={id}>
              <LinkRow
                to={`/video/${video.id}`}
                leading={<Thumb src={video.thumbnail_url} alt="" className="w-32 shrink-0" />}
                title={video.title || text.untitled}
                detail={<>{video.channel?.name && <span className="min-w-0 truncate">{video.channel.name}</span>}<span className="shrink-0">{timeAgo(createdAt)}</span></>}
              />
            </li>
          ))}
        </ul>
        {found.length > count && <Button size="sm" className="ml-3 mt-4" onClick={() => setCount(count + SCREENFUL)}>{common.showMore}</Button>}
      </>
    );
  };

  return (
    <PageArea>
      <Page width="medium">
        <PageHeader title={text.title} />
        {((videos?.length ?? 0) > SCREENFUL || search !== '') && <LiveSearch label={text.search} value={search} onChange={(value) => { setSearch(value); setCount(SCREENFUL); }} className="mb-4 w-full sm:w-64" />}
        <div className="-mx-3">{list()}</div>
      </Page>
    </PageArea>
  );
}
