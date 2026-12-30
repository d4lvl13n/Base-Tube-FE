import React from 'react';
import { hubCreatePass } from '../../../copy/hubCreatePass';
import { Thumb } from '../../../ui';
import { formatDuration } from '../passHelpers';
import type { ShownVideo } from './passVideos';

/** The videos of a saved draft, to look at. */
export function SavedVideos({ videos, action }: { videos: ShownVideo[]; action: React.ReactNode }) {
  return (
    <section aria-labelledby="pass-videos">
      <header className="mb-3 flex min-h-8 items-center justify-between gap-3">
        <h2 id="pass-videos" className="text-title font-semibold text-st-fg">{hubCreatePass.videos.chosen}</h2>
        {action}
      </header>
      <ol className="space-y-1">
        {videos.map((video) => <li key={video.key} className="flex min-h-16 items-center gap-3 py-1"><VideoFacts video={video} /></li>)}
      </ol>
    </section>
  );
}

/** The picture, title and length of a video, in a row. */
export function VideoFacts({ video, children, below }: { video: ShownVideo; /** In place of the title: the field that changes it. */ children?: React.ReactNode; /** Under its length. */ below?: React.ReactNode }) {
  return (
    <>
      <Thumb src={video.thumbnail} alt="" className="w-24 shrink-0 sm:w-28" />
      <div className="min-w-0 flex-1">
        {children ?? <p className="truncate text-ui font-medium text-st-fg">{video.title}</p>}
        <p className="mt-0.5 text-ui-sm tabular-nums text-st-fg-2">{formatDuration(video.duration)}</p>
        {below}
      </div>
    </>
  );
}
