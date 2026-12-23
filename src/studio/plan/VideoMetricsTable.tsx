import React from 'react';
import { ChevronRight } from 'lucide-react';
import type { ChannelAuditV2PerVideo } from '../../types/ctr';
import { plan as copy } from '../copy/plan';
import { cn } from '../ui';
import { MeasureRows, MeasureValue } from './MeasureList';
import { columnNotes, measuredVideos, readMeasures, readSources, type MeasuredVideo } from './metrics';
import { RowThumb, rowClass } from './OpenRow';
import { Section, ShortList } from './Section';

const column = 'sm:w-28 sm:shrink-0 sm:text-right';

/**
 * Every video with its impressions, clicks and watch time, the most shown first. A row opens
 * the video (`onOpenVideo`), or its other measures in place. On a phone the numbers stand
 * under the title, each with its name.
 */
export function VideoMetricsTable({ videos, onOpenVideo }: { videos: ChannelAuditV2PerVideo[]; onOpenVideo?: (videoId: string) => void }) {
  const rows = measuredVideos(videos);
  if (!rows.length) return null;
  const { info, period, notes } = readSources(rows);
  const columns = readMeasures(rows[0].metrics).main;
  return (
    <Section title={copy.metrics.title} info={info} aside={period}>
      <div aria-hidden="true" className="hidden items-end gap-4 pb-1 text-ui-sm text-st-fg-3 sm:flex">
        <span className="min-w-0 flex-1">{copy.metrics.video}</span>
        {columns.map(({ key, label }) => (
          <span key={key} className={column}>
            {label}
            {notes[key] && <span className="block text-ui-xs">{notes[key]}</span>}
          </span>
        ))}
        <span className="w-4 shrink-0" />
      </div>
      {columnNotes(columns, notes).map((note) => <p key={note} className="pb-1 text-ui-sm text-st-fg-3 sm:hidden">{note}</p>)}
      <ShortList limit={8}>{rows.map((video) => <VideoRow key={video.videoId} video={video} notes={notes} onOpen={onOpenVideo} />)}</ShortList>
    </Section>
  );
}

function VideoRow({ video, notes, onOpen }: { video: MeasuredVideo; notes: Record<string, string>; onOpen?: (videoId: string) => void }) {
  const { main, more } = readMeasures(video.metrics);
  const line = (
    <>
      <RowThumb video={video} className="self-start sm:self-center" />
      <span className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-4">
        <span className="line-clamp-2 min-w-0 text-ui font-medium text-st-fg sm:flex-1">{video.title}</span>
        {main.map((measure) => (
          <span key={measure.key} className={cn('flex items-baseline justify-between gap-3 text-ui sm:block', column, measure.absence && notes[measure.key] === measure.absence.label && 'hidden')}>
            <span className="shrink-0 text-ui-sm text-st-fg-3 sm:sr-only">{measure.label}</span>
            <span className="text-right"><MeasureValue measure={measure} said={notes[measure.key]} /></span>
          </span>
        ))}
      </span>
      <ChevronRight aria-hidden="true" className={cn('size-4 shrink-0 text-st-fg-3', !onOpen && 'transition-transform duration-200 ease-st-out group-open/row:rotate-90')} />
    </>
  );
  return (
    <li className="-mx-3">
      {onOpen ? (
        <button type="button" className={rowClass} onClick={() => onOpen(video.videoId)}>{line}</button>
      ) : (
        <details className="group/row">
          <summary className={cn(rowClass, 'cursor-pointer list-none [&::-webkit-details-marker]:hidden')}>{line}</summary>
          <div className="px-3 pb-5 pt-1 sm:pl-[8.75rem]"><div className="sm:max-w-md"><MeasureRows measures={more} /></div></div>
        </details>
      )}
    </li>
  );
}
