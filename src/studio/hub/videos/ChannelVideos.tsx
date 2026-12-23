import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { Channel } from '../../../types/channel';
import { common } from '../../copy/common';
import { hubVideos as words } from '../../copy/hubVideos';
import { Button, ButtonLink, EmptyState, LoadError, cn } from '../../ui';
import { useUrlState } from '../../useUrlState';
import { useViewport } from '../../useViewport';
import { ADD_VIDEOS } from '../nav';
import { DeleteVideos } from './DeleteVideos';
import { VideoSheet } from './edit/VideoSheet';
import { ListBar } from './ListBar';
import { ListSkeleton } from './ListSkeleton';
import { DEFAULT_FILTERS, hasActiveFilters, type HubVideo, type VideoFilters, type VideoSortOption, type VideoVisibilityFilter } from './types';
import { useOpenVideo } from './useOpenVideo';
import { useSelection } from './useSelection';
import { StillThere, useVideoActions } from './useVideoActions';
import { useVideoList } from './useVideoList';
import { rowId, VideoRow } from './VideoRow';
import { ORDERS, SHOWN, VideoTools } from './VideoTools';

const LIST = 'channel-videos';

/** A panel is gone, and what opened it too: the keyboard goes on from the list, not from the top of the page. */
const focusIfLost = (...ids: string[]) => window.setTimeout(() => {
  if (document.activeElement && document.activeElement !== document.body) return;
  ids.map((id) => document.getElementById(id)).find(Boolean)?.focus();
}, 300);

export interface ChannelVideosProps {
  channel: Channel;
  /** Says whether the channel has no video at all. */
  onEmpty: (empty: boolean) => void;
}

export function ChannelVideos({ channel, onEmpty }: ChannelVideosProps) {
  const [q, setQ] = useUrlState<string>('q', DEFAULT_FILTERS.q);
  const [visibility, setVisibility] = useUrlState<VideoVisibilityFilter>('visibility', DEFAULT_FILTERS.visibility, SHOWN);
  const [sort, setSort] = useUrlState<VideoSortOption>('sort', DEFAULT_FILTERS.sort, ORDERS);
  const filters: VideoFilters = { q, visibility, sort };
  const filtered = hasActiveFilters(filters);

  const phone = useViewport() === 'phone';
  const list = useVideoList(String(channel.id), filters);
  const { videos } = list;
  const actions = useVideoActions(String(channel.id), list.watchAgain);
  const selection = useSelection(videos, `${q} ${visibility} ${sort}`);
  const [changing, setChanging] = useState(false);

  const unsaved = useRef(false);
  const [held, setHeld] = useState(0);
  const { panel, open, close } = useOpenVideo({ unsaved, onHeld: () => setHeld((count) => count + 1), onMade: list.refetch });

  // The videos named stay in the question while it closes.
  const [removal, setRemoval] = useState<{ open: boolean; videos: readonly HubVideo[] }>({ open: false, videos: [] });
  const askToDelete = useCallback((chosen: readonly HubVideo[]) => setRemoval({ open: true, videos: chosen }), []);
  const remove = async () => {
    try {
      await actions.remove(removal.videos);
      focusIfLost(LIST);
    } catch (failure) {
      // The question stays, about those that are still there.
      if (failure instanceof StillThere) setRemoval(({ videos: asked }) => ({ open: true, videos: asked.filter(({ id }) => failure.left.includes(id)) }));
      throw failure;
    }
  };
  const makeSelectedPublic = async (isPublic: boolean) => {
    setChanging(true);
    // Those that failed stay ticked, to try them again.
    selection.set(await actions.setSeveralPublic(selection.selected, isPublic));
    setChanging(false);
  };

  const { id: openId } = panel;
  const empty = videos.length === 0;
  const none = empty && !list.isLoading && !list.isError && !filtered;
  // Before anything is drawn: the header's button must not show for an instant.
  useLayoutEffect(() => { onEmpty(none); return () => onEmpty(false); }, [none, onEmpty]);
  return (
    <>
      {!none && <VideoTools filters={filters} onSearch={setQ} onShow={setVisibility} onOrder={setSort} />}
      {list.isLoading ? <ListSkeleton />
        : list.isError && empty ? <LoadError retrying={list.isFetching} onRetry={list.refetch}>{words.failed}</LoadError>
        : none ? <EmptyState title={words.empty} action={<ButtonLink variant="primary" to={ADD_VIDEOS}>{words.add}</ButtonLink>} />
        : empty ? <EmptyState title={words.noMatch} action={<Button onClick={() => { setQ(''); setVisibility('all'); }}>{words.showAll}</Button>} />
        : (
          <>
            <ListBar
              total={list.total}
              loaded={videos.length}
              selected={selection.selected.length}
              busy={changing}
              phone={phone}
              onSelectAll={(all) => selection.set(all ? videos.map(({ id }) => id) : [])}
              onMakePublic={(isPublic) => void makeSelectedPublic(isPublic)}
              onDelete={() => askToDelete(selection.selected)}
            />
            <ul id={LIST} tabIndex={-1} aria-label={words.title} aria-busy={list.isStale || undefined} className={cn('outline-none transition-opacity duration-150', list.isStale && 'opacity-50')}>
              {videos.map((video) => (
                <VideoRow
                  key={video.id}
                  video={video}
                  progress={list.progress[video.id]}
                  selected={selection.selected.includes(video)}
                  phone={phone}
                  onSelect={selection.toggle}
                  onOpen={open}
                  onDelete={askToDelete}
                  actions={actions}
                />
              ))}
            </ul>
            <div className="mt-6 flex justify-center empty:hidden">
              {list.moreFailed ? <LoadError className="w-full" retrying={list.isFetchingMore} onRetry={list.more}>{words.moreFailed}</LoadError>
                : list.hasMore && <Button loading={list.isFetchingMore} onClick={list.more}>{common.showMore}</Button>}
            </div>
          </>
        )}
      <DeleteVideos open={removal.open} videos={removal.videos} onClose={() => setRemoval((before) => ({ ...before, open: false }))} onConfirm={remove} />
      {openId !== null && (
        <VideoSheet
          key={panel.visit}
          id={openId}
          open={panel.open}
          channel={channel}
          row={videos.find(({ id }) => id === openId)}
          progress={list.progress[openId]}
          actions={actions}
          unsaved={unsaved}
          held={held}
          onClose={() => { close(); focusIfLost(rowId(openId), LIST); }}
        />
      )}
    </>
  );
}
