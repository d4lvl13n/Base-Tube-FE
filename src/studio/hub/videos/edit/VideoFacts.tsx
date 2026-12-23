import React from 'react';
import type { ProcessingVideo } from '../../../../hooks/useVideoProcessing';
import { hubVideos } from '../../../copy/hubVideos';
import { Button, ButtonLink, Notice, Switch } from '../../../ui';
import type { HubVideo } from '../types';
import type { VideoActions } from '../useVideoActions';
import { failureReason } from '../processing';
import { isPlayable } from '../videoFormat';
import { draftOf, isDraft, watchPage } from '../videoLinks';
import { RetryButton } from '../VideoRow';
import { VideoStatus } from '../VideoStatus';

const words = hubVideos.edit;

export interface VideoFactsProps {
  video: HubVideo;
  progress?: ProcessingVideo;
  actions: VideoActions;
}

/** Beside the picture: who can see the video, and its link. These apply at once, saving is for the fields below. */
export function VideoFacts({ video, progress, actions }: VideoFactsProps) {
  const playable = isPlayable(video.status);
  const draft = isDraft(video);
  return (
    <div className="flex min-w-0 flex-col items-start gap-4">
      {!draft && (
        <Switch
          className="self-stretch"
          label={words.public}
          info={playable ? words.publicInfo : words.publicLater}
          checked={video.is_public}
          disabled={!video.is_public && !playable}
          onChange={(next) => void actions.setPublic(video, next)}
        />
      )}
      {video.status !== 'failed' && <VideoStatus video={video} progress={progress} sayPrivate={false} />}
      <div className="flex flex-wrap gap-2">
        {playable && <ButtonLink size="sm" to={watchPage(video.id)} target="_blank" rel="noopener">{hubVideos.list.view}</ButtonLink>}
        <Button size="sm" onClick={() => void actions.copyLink(video)}>{hubVideos.list.copyLink}</Button>
      </div>
    </div>
  );
}

/** What must be known before changing the video, with the way to act on it. */
export function VideoNotices({ video, progress, actions }: VideoFactsProps) {
  const address = draftOf(video);
  return (
    <>
      {video.status === 'failed' && <Notice tone="danger" action={<RetryButton video={video} actions={actions} />}>{failureReason(progress)}</Notice>}
      {address && <Notice action={<ButtonLink size="sm" to={address}>{hubVideos.list.openDraft}</ButtonLink>}>{isDraft(video) ? words.draft : words.publishedDraft}</Notice>}
    </>
  );
}
