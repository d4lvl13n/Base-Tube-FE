import React from 'react';
import { channel as copy } from '../copy/channel';
import { isShort } from '../plan/format';
import { cn, Thumb } from '../ui';
import { useReport } from './ReportContext';

/** The thumbnail to redo. When the same change fits several videos, the small ones choose which. */
export function RemakeVideos({ videoIds, chosen, onChoose }: { videoIds: string[]; chosen: string; onChoose: (videoId: string) => void }) {
  const { find, titleOf, openVideo } = useReport();
  const video = find(chosen);
  const title = titleOf(chosen);
  return (
    <div className="min-w-0">
      <button type="button" aria-label={copy.report.openVideo(title)} onClick={() => openVideo(chosen)} className="group/video block w-full rounded-lg text-left">
        <Thumb src={video?.thumbnailUrl} alt="" fit={video && isShort(video) ? 'contain' : 'cover'} className="transition-opacity duration-150 group-hover/video:opacity-85" />
        <span className="mt-2 block truncate text-ui-sm text-st-fg-3 transition-colors duration-150 group-hover/video:text-st-fg">{title}</span>
      </button>
      {videoIds.length > 1 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {videoIds.map((videoId) => (
            <button
              key={videoId}
              type="button"
              aria-label={titleOf(videoId)}
              aria-pressed={videoId === chosen}
              onClick={() => onChoose(videoId)}
              className={cn('w-16 rounded-md transition-opacity duration-150', videoId === chosen ? 'ring-2 ring-st-fg ring-offset-2 ring-offset-st-surface' : 'opacity-60 hover:opacity-100')}
            >
              <Thumb src={find(videoId)?.thumbnailUrl} alt="" className="rounded-md" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
