import React from 'react';
import { plan as copy } from '../copy/plan';
import { RowThumb } from './OpenRow';
import { formatCount, formatPace, youtubeUrl } from './format';
import type { Breakout, PlanVideo } from './readNumbers';

const pace = (video: PlanVideo, byPace: boolean) =>
  byPace && typeof video.viewsPerMonth === 'number' ? copy.viewsAMonth(formatPace(video.viewsPerMonth)) : copy.views(formatCount(video.views));

const Side = ({ label, video, byPace }: { label: string; video: PlanVideo; byPace: boolean }) => (
  <li className="min-w-0">
    <a href={youtubeUrl(video)} target="_blank" rel="noopener noreferrer" className="-m-2 flex items-center gap-4 rounded-lg p-2 transition-colors duration-150 hover:bg-st-fill">
      <RowThumb video={video} className="w-28 sm:w-32" />
      <span className="min-w-0 text-ui-sm">
        <span className="block font-medium text-st-fg">{label}</span>
        <span className="block truncate text-st-fg-2">{video.title}</span>
        <span className="block tabular-nums text-st-fg-2">{pace(video, byPace)}</span>
      </span>
    </a>
  </li>
);

/** The proof of the sentence above it: the habit, and the video that did much better. */
export function BreakoutPair({ breakout: { usual, best, times, byPace } }: { breakout: Breakout }) {
  const label = times ? copy.usual.times(times, byPace) : byPace ? copy.usual.fastest : copy.usual.mostViewed;
  return (
    <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
      <Side label={label} video={best} byPace={byPace} />
      {usual && <Side label={copy.usual.usual} video={usual} byPace={byPace} />}
    </ul>
  );
}
