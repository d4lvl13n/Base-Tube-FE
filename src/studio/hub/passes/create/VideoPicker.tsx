import React, { useState } from 'react';
import type { YouTubeVideoItem } from '../../../../api/youtubeVideos';
import { useYouTubeVideos } from '../../../../hooks/useYouTubeVideos';
import { common } from '../../../copy/common';
import { hubChannels } from '../../../copy/hubChannels';
import { hubCreatePass } from '../../../copy/hubCreatePass';
import { Button, EmptyState, InfoTip, LoadError, Notice, Skeleton, Thumb } from '../../../ui';
import { formatDuration } from '../passHelpers';
import { ConnectionEffect } from './ConnectionEffect';
import { PasteLink } from './PasteLink';
import { videoIdOf, type VideoRow } from './types';
import { useConnectYouTube } from './useConnectYouTube';

const words = hubCreatePass.videos;
const GRID = 'grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 lg:grid-cols-4';

export interface VideoPickerProps {
  rows: VideoRow[];
  onToggle: (video: VideoRow) => void;
  onAdd: (video: VideoRow) => void;
}

/** The creator's unlisted videos on YouTube. A press adds one or takes it out; its number is its place in the pass. */
export function VideoPicker({ rows, onToggle, onAdd }: VideoPickerProps) {
  const library = useYouTubeVideos({ maxResults: 20 });
  const [pasting, setPasting] = useState(false);
  const pages = library.data?.pages ?? [];
  // Two pages can hold the same video when one is added on YouTube in between.
  const videos = Array.from(new Map(pages.flatMap((page) => page.videos).map((video) => [video.videoId, video])).values());
  const channel = pages[0]?.channel?.title;
  const chosen = rows.map((row) => videoIdOf(row.value));
  // With nothing to pick from, a link is the only way on: its field is open.
  const linkOpen = pasting || (!library.isPending && videos.length === 0);

  return (
    <section aria-labelledby="unlisted-videos">
      <header className="mb-4 flex min-h-8 flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-1.5">
          <h2 id="unlisted-videos" className="min-w-0 text-title font-semibold text-st-fg">{channel ? words.unlistedOn(channel) : words.unlisted}</h2>
          <InfoTip label={words.about}>{words.info}</InfoTip>
        </div>
        {!linkOpen && <Button size="sm" onClick={() => setPasting(true)}>{words.paste}</Button>}
      </header>
      <div className="space-y-6">
        {library.isError && <LibraryError error={library.error} retrying={library.isFetching} onRetry={() => void (videos.length ? library.fetchNextPage() : library.refetch())} />}
        {linkOpen && <PasteLink taken={chosen} focused={pasting} onAdd={onAdd} />}
        {library.isPending ? (
          <div role="status" className={GRID}>
            <span className="sr-only">{words.loading}</span>
            {Array.from({ length: 8 }, (_, index) => <div key={index}><Skeleton className="aspect-video rounded-lg" /><Skeleton className="mt-2 h-4 w-3/4" /></div>)}
          </div>
        ) : videos.length > 0 ? (
          <ul className={GRID}>
            {videos.map((video) => (
              <li key={video.videoId}><VideoTile video={video} position={chosen.indexOf(video.videoId) + 1} onPress={() => onToggle(rowOf(video))} /></li>
            ))}
          </ul>
        ) : !library.isError && (
          <EmptyState title={words.none} action={<Button loading={library.isFetching} onClick={() => void library.refetch()}>{words.lookAgain}</Button>}>{words.noneHint}</EmptyState>
        )}
        {library.hasNextPage && !library.isError && (
          <div className="text-center"><Button loading={library.isFetchingNextPage} onClick={() => void library.fetchNextPage()}>{common.showMore}</Button></div>
        )}
      </div>
    </section>
  );
}

function VideoTile({ video, position, onPress }: { video: YouTubeVideoItem; /** 0 when it is not in the pass. */ position: number; onPress: () => void }) {
  const duration = formatDuration(video.durationSeconds);
  return (
    <button type="button" aria-label={video.title} aria-pressed={position > 0} onClick={onPress} className="group block w-full rounded-lg text-left transition-transform duration-150 ease-st-out active:scale-[0.98]">
      <Thumb src={video.thumbnailUrl} alt="">
        {duration && <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 text-ui-xs font-medium tabular-nums text-st-fg">{duration}</span>}
        {position > 0 && <span className="absolute left-1.5 top-1.5 grid h-6 min-w-6 place-items-center rounded-full bg-st-fg px-1.5 text-ui-xs font-semibold tabular-nums text-st-shell">{position}</span>}
        <span data-chosen={position > 0} className="absolute inset-0 rounded-[inherit] outline outline-2 -outline-offset-2 outline-transparent transition-[outline-color] duration-150 group-hover:outline-white/40 data-[chosen=true]:outline-white" />
      </Thumb>
      <span className="mt-2 line-clamp-2 min-h-9 text-ui-sm text-st-fg">{video.title}</span>
    </button>
  );
}

const rowOf = (video: YouTubeVideoItem): VideoRow => ({ value: video.url, title: video.title, duration: video.durationSeconds, thumbnail_url: video.thumbnailUrl });

function LibraryError({ error, retrying, onRetry }: { error: unknown; retrying: boolean; onRetry: () => void }) {
  const youtube = useConnectYouTube();
  const answer = (error as { response?: { data?: { code?: string; error?: { code?: string } | string } } })?.response?.data;
  const code = (typeof answer?.error === 'object' ? answer.error?.code : undefined) ?? answer?.code;
  if (code !== 'YOUTUBE_NOT_LINKED') return <LoadError onRetry={onRetry} retrying={retrying}>{code === 'YOUTUBE_API_RATE_LIMITED' ? words.busy : words.failed}</LoadError>;
  return (
    <Notice tone="danger" action={<Button size="sm" loading={youtube.opening} onClick={youtube.connect}>{hubChannels.youtube.connect}</Button>}>
      <p>{youtube.failed ? hubChannels.youtube.didNotOpen : words.notLinked}</p>
      <ConnectionEffect />
    </Notice>
  );
}
