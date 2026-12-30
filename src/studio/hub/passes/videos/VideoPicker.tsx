import React, { useMemo, useState } from 'react';
import { youtubeAuthApi } from '../../../../api/youtubeAuth';
import type { YouTubeVideoItem } from '../../../../api/youtubeVideos';
import { useYouTubeAuth } from '../../../../hooks/useYouTubeAuth';
import { useYouTubeVideos } from '../../../../hooks/useYouTubeVideos';
import { plainApiError } from '../../../../utils/plainApiError';
import { common } from '../../../copy/common';
import { hubPasses } from '../../../copy/hubPasses';
import { Button, Checkbox, Disclosure, LoadError, Notice, SearchInput, Skeleton, Thumb } from '../../../ui';
import { hubError } from '../../hubError';
import { DescriptionField } from '../InPlace';
import { formatDuration } from '../passHelpers';
import { PastedVideos, PasteLink } from './PasteLink';
import type { ChosenVideo } from './youtube';

const words = hubPasses.picker;

export interface VideoPickerProps {
  chosen: readonly ChosenVideo[];
  onChange: (chosen: ChosenVideo[]) => void;
  /** YouTube ids already in the pass. */
  taken: ReadonlySet<string>;
  /** One video only: choosing another one replaces the choice. */
  one?: boolean;
}

const Choice = ({ video, checked, taken, onToggle }: { video: YouTubeVideoItem; checked: boolean; taken: boolean; onToggle: () => void }) => (
  <Checkbox
    className="items-center rounded-lg px-3 py-2 transition-colors duration-150 hover:bg-st-fill"
    checked={checked}
    disabled={taken}
    onChange={onToggle}
    label={
      <span className="flex items-center gap-3">
        <Thumb src={video.thumbnailUrl} alt="" className="w-24 shrink-0" />
        <span className="min-w-0">
          <span className="line-clamp-2 font-medium">{video.title}</span>
          <span className="block tabular-nums text-st-fg-2">{taken ? words.inPass : formatDuration(video.durationSeconds)}</span>
        </span>
      </span>
    }
  />
);

/**
 * Opens Google, which comes back to Business. Not the `startOAuth` of `useYouTubeAuth`: that one
 * keeps a failure to itself, and the button looks dead.
 */
function ConnectYouTube() {
  const [state, setState] = useState<'idle' | 'opening' | 'failed'>('idle');
  const connect = async () => {
    setState('opening');
    try {
      window.location.href = await youtubeAuthApi.startOAuth('business');
    } catch {
      setState('failed');
    }
  };
  const failed = state === 'failed';
  return (
    <Notice
      tone={failed ? 'danger' : 'info'}
      title={failed ? words.connectFailed : words.notConnected}
      action={<Button size="sm" loading={state === 'opening'} onClick={() => void connect()}>{words.connect}</Button>}
    />
  );
}

/** The creator's unlisted YouTube videos, to tick; or one by its link. */
export function VideoPicker({ chosen, onChange, taken, one = false }: VideoPickerProps) {
  const { status } = useYouTubeAuth();
  const list = useYouTubeVideos({ enabled: status === 'linked', maxResults: 20 });
  const [search, setSearch] = useState('');
  const videos = useMemo(() => Array.from(new Map(list.data?.pages.flatMap((page) => page.videos).map((video) => [video.videoId, video])).values()), [list.data]);

  const problem = list.isError ? hubError(list.error, words.failed) : null;
  const unlinked = status === 'unlinked' || plainApiError(list.error).code === 'YOUTUBE_NOT_LINKED';
  const text = search.trim().toLowerCase();
  const found = videos.filter((video) => video.title.toLowerCase().includes(text));

  const add = (video: ChosenVideo) => onChange(one ? [video] : [...chosen, video]);
  const change = (next: ChosenVideo) => onChange(chosen.map((video) => (video.id === next.id ? next : video)));
  const drop = (id: string) => onChange(chosen.filter((video) => video.id !== id));

  return (
    <div className="space-y-5">
      {unlinked ? (
        <ConnectYouTube />
      ) : list.data ? (
        <div>
          {videos.length > 0 && <SearchInput className="mb-3" label={words.search} placeholder={words.search} value={search} onValueChange={setSearch} clearLabel={common.clearSearch} />}
          {found.length > 0 ? (
            <ul aria-label={words.list} className="-mx-3">
              {found.map((video) => {
                const choice = chosen.find(({ id }) => id === video.videoId);
                const checked = Boolean(choice);
                return (
                  <li key={video.videoId}>
                    <Choice video={video} checked={checked} taken={taken.has(video.videoId)} onToggle={() => (checked ? drop(video.videoId) : add({ id: video.videoId, url: video.url, title: video.title }))} />
                    {/* A new video that takes the place of another keeps its description. */}
                    {choice && !one && <div className="pb-2 pl-[8.75rem] pr-3"><DescriptionField title={video.title} value={choice.description} onChange={(description) => change({ ...choice, description })} /></div>}
                  </li>
                );
              })}
            </ul>
          ) : <p role="status" className="py-6 text-center text-ui text-st-fg-2">{videos.length ? words.noMatch : words.empty}</p>}
          {problem ? <LoadError className="mt-2" retrying={list.isFetching} onRetry={() => void list.fetchNextPage()}>{problem}</LoadError>
            : list.hasNextPage && <Button variant="ghost" className="mt-2" loading={list.isFetchingNextPage} onClick={() => void list.fetchNextPage()}>{common.showMore}</Button>}
        </div>
      ) : problem ? (
        <LoadError retrying={list.isFetching} onRetry={() => void list.refetch()}>{problem}</LoadError>
      ) : (
        <div aria-busy="true" className="space-y-3 pt-12">{[0, 1, 2, 3].map((row) => <Skeleton key={row} className="h-14 w-full" />)}</div>
      )}
      <Disclosure summary={words.paste} defaultOpen={unlinked || (Boolean(problem) && !list.data)}>
        <div className="space-y-5">
          <PasteLink chosen={chosen} taken={taken} onAdd={add} />
          <PastedVideos videos={chosen.filter((video) => video.pasted)} describe={!one} onRemove={drop} onChange={change} />
        </div>
      </Disclosure>
    </div>
  );
}
