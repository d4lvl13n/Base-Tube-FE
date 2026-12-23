import React from 'react';
import type { ProcessingVideo } from '../../../hooks/useVideoProcessing';
import { hubVideos } from '../../copy/hubVideos';
import { shortDay, timeAgo } from '../../time';
import { Badge } from '../../ui';
import { failureReason, phaseOf, processingStep } from './processing';
import type { HubVideo } from './types';
import { isDraft } from './videoLinks';

const words = hubVideos.list;
const WEEK_MS = 7 * 86_400_000;

/** "2 hours ago" for the ones a creator still thinks of in hours, the date for the others. */
const when = (date: string) => (Date.now() - new Date(date).getTime() < WEEK_MS ? timeAgo(date) : shortDay(date));

export interface VideoStatusProps {
  video: HubVideo;
  progress?: ProcessingVideo;
  /** Nothing else on the row says that a video is private. */
  sayPrivate: boolean;
}

/** The quiet line of a video: its figures once it can be watched, before that where its processing is. */
export function VideoStatus({ video, progress, sayPrivate }: VideoStatusProps) {
  const phase = phaseOf(video.status);
  return (
    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-ui-sm tabular-nums text-st-fg-2">
      {phase === 'failed' ? <><Badge tone="danger">{words.failed}</Badge><span className="line-clamp-2 min-w-0">{failureReason(progress)}</span></>
        : phase === 'processing' ? <><Badge>{words.processing}</Badge><span>{processingStep(progress)}</span></>
        : isDraft(video) ? <Badge>{words.draft}</Badge>
        : (
          <>
            {sayPrivate && !video.is_public && <Badge>{hubVideos.shown.private}</Badge>}
            <span>{words.views(video.views_count ?? 0)}</span>
            <span className="max-sm:hidden">{words.likes(video.likes_count ?? 0)}</span>
          </>
        )}
      {phase === 'ready' && <span>{when(video.createdAt)}</span>}
    </div>
  );
}
