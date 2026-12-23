import React from 'react';
import type { InsightsPackaging, InsightsPackagingFix, InsightsPerVideoNote } from '../../../../types/insights';
import { hubAnalytics } from '../../../copy/hubAnalytics';
import { LinkRow, Panel, Thumb } from '../../../ui';

const words = hubAnalytics.insights;
type OpenVideo = (id: string) => void;

/** What to change, the first thing first. */
export const Fixes = ({ fixes }: { fixes: readonly InsightsPackagingFix[] }) => (
  <Panel title={words.fixes}>
    <ol className="space-y-5">
      {[...fixes].sort((a, b) => a.order - b.order).map((fix, index) => (
        <li key={`${fix.order} ${fix.title}`} className="flex gap-4">
          <span aria-hidden="true" className="w-4 shrink-0 text-right font-semibold tabular-nums text-st-fg-3">{index + 1}</span>
          <div className="min-w-0">
            <h3 className="font-medium">{fix.title}</h3>
            <p className="mt-1 text-st-fg-2">{fix.detail}</p>
          </div>
        </li>
      ))}
    </ol>
  </Panel>
);

/** One video a point is about. It opens its statistics. */
const VideoRow = ({ video, detail, onOpenVideo }: { video: InsightsPerVideoNote; detail?: string; onOpenVideo: OpenVideo }) => (
  <LinkRow
    onClick={() => onOpenVideo(video.videoId)}
    leading={<Thumb src={video.thumbnailUrl} alt="" className="w-20 shrink-0" />}
    title={video.videoTitle || hubAnalytics.untitled}
    detail={detail}
  />
);

/** Where the videos promise one thing and show another, with the videos it is about. */
export const WeakPoints = ({ packaging, onOpenVideo }: { packaging: InsightsPackaging; onOpenVideo: OpenVideo }) => (
  <Panel title={words.gaps}>
    <ul className="space-y-5">
      {packaging.gaps.map((gap) => {
        const videos = packaging.perVideo.filter((note) => gap.videoIds.includes(note.videoId));
        return (
          <li key={gap.text}>
            <p>{gap.text}</p>
            {videos.length > 0 && <ul className="-mx-3 mt-2">{videos.map((video) => <li key={video.videoId}><VideoRow video={video} onOpenVideo={onOpenVideo} /></li>)}</ul>}
          </li>
        );
      })}
    </ul>
  </Panel>
);

/** One remark for each video that was looked at. */
export const VideoNotes = ({ notes, onOpenVideo }: { notes: readonly InsightsPerVideoNote[]; onOpenVideo: OpenVideo }) => (
  <Panel title={words.notes} bodyClassName="px-2 pb-2 pt-3">
    <ul>{notes.map((note) => <li key={note.videoId}><VideoRow video={note} detail={note.note} onOpenVideo={onOpenVideo} /></li>)}</ul>
  </Panel>
);
