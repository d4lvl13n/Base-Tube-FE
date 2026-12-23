import React, { memo, useState } from 'react';
import type { ProcessingVideo } from '../../../hooks/useVideoProcessing';
import { hubVideos } from '../../copy/hubVideos';
import { Button, ButtonLink, Checkbox, Switch, Thumb, cn } from '../../ui';
import type { HubVideo } from './types';
import { titleOf, type VideoActions } from './useVideoActions';
import { coverOf, formatDuration, isPlayable } from './videoFormat';
import { draftOf, isDraft } from './videoLinks';
import { VideoMenu } from './VideoMenu';
import { VideoStatus } from './VideoStatus';

const words = hubVideos.list;

/** The title of a row, to bring it into view. */
export const rowId = (id: number) => `video-${id}`;

export interface VideoRowProps {
  video: HubVideo;
  progress?: ProcessingVideo;
  selected: boolean;
  /** No room for the switch: the menu has it. */
  phone: boolean;
  onSelect: (id: number, selected: boolean) => void;
  onOpen: (id: number) => void;
  onDelete: (videos: readonly HubVideo[]) => void;
  actions: VideoActions;
}

/** One video. The whole row opens it; what is on top of the row does its own thing. */
export const VideoRow = memo(function VideoRow({ video, progress, selected, phone, onSelect, onOpen, onDelete, actions }: VideoRowProps) {
  const title = titleOf(video);
  return (
    <li className={cn('relative flex items-center gap-3 rounded-xl py-2 pl-2 pr-1 transition-colors duration-150 hover:bg-st-fill sm:px-3', selected && 'bg-st-fill')}>
      <Checkbox label={<span className="sr-only">{words.select(title)}</span>} checked={selected} onChange={(on) => onSelect(video.id, on)} className="z-10 -my-2 -ml-2 items-center self-stretch pl-2 sm:-ml-3 sm:pl-3" />
      <Thumb src={coverOf(video)} alt="" className="w-24 shrink-0 sm:w-32">
        {video.duration > 0 && (
          <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1 text-ui-xs tabular-nums text-st-fg">
            <span className="sr-only">{words.length(formatDuration(video.duration))}</span>
            <span aria-hidden="true">{formatDuration(video.duration)}</span>
          </span>
        )}
      </Thumb>
      <div className="min-w-0 flex-1">
        <button
          type="button"
          id={rowId(video.id)}
          aria-haspopup="dialog"
          onClick={() => onOpen(video.id)}
          className="line-clamp-2 max-w-full text-left font-medium text-st-fg outline-offset-4 after:absolute after:inset-0 after:content-[''] sm:line-clamp-1"
        >
          {title}
        </button>
        <VideoStatus video={video} progress={progress} sayPrivate={phone} />
      </div>
      {!phone && <div className="relative z-10 flex w-24 shrink-0 justify-end"><MainControl video={video} actions={actions} /></div>}
      <VideoMenu video={video} phone={phone} actions={actions} onDelete={onDelete} />
    </li>
  );
});

/** What a creator does most with a video in this state. */
function MainControl({ video, actions }: { video: HubVideo; actions: VideoActions }) {
  const title = titleOf(video);
  if (video.status === 'failed' && !video.is_public) return <RetryButton video={video} actions={actions} label={words.retryOf(title)} />;
  if (isDraft(video)) return <ButtonLink size="sm" to={draftOf(video)!} aria-label={words.openDraftOf(title)}>{words.openDraft}</ButtonLink>;
  return (
    <Switch
      label={<span className="sr-only">{words.publicOf(title)}</span>}
      checked={video.is_public}
      disabled={!video.is_public && !isPlayable(video.status)}
      onChange={(next) => void actions.setPublic(video, next)}
    />
  );
}

/** Asks for the processing to be done again. */
export function RetryButton({ video, actions, label }: { video: HubVideo; actions: VideoActions; label?: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <Button size="sm" loading={busy} aria-label={label} onClick={() => { setBusy(true); void actions.retry(video).finally(() => setBusy(false)); }}>
      {words.retry}
    </Button>
  );
}
