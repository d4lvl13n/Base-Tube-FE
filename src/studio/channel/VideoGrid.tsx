import React, { useState } from 'react';
import type { ChannelAuditV2PerVideo, ChannelAuditV2ReviewQueue } from '../../types/ctr';
import { channel as copy } from '../copy/channel';
import { common } from '../copy/common';
import { formatCount, isShort } from '../plan/format';
import { Section } from '../plan/Section';
import { Button, Thumb } from '../ui';
import { roundRatio } from './format';
import { useReport } from './ReportContext';

const FIRST = 8;

export interface VideoGridProps {
  title: string;
  videos: ChannelAuditV2PerVideo[];
  /** The videos far from the median, picked by the audit. */
  queue?: ChannelAuditV2ReviewQueue;
}

/** The videos read for this audit, the most viewed first. A card opens what was seen on it. */
export function VideoGrid({ title, videos, queue }: VideoGridProps) {
  const { openVideo } = useReport();
  const [all, setAll] = useState(false);
  if (!videos.length) return null;
  const sorted = [...videos].sort((a, b) => b.views - a.views);
  const long = sorted.length > FIRST + 2;
  const median = queue?.medianViews ?? 0;
  const far = new Set([...(queue?.high ?? []), ...(queue?.low ?? [])].map((item) => item.videoId));
  return (
    <Section title={title} info={median > 0 && far.size > 0 && copy.videos.medianInfo(formatCount(median))}>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
        {(long && !all ? sorted.slice(0, FIRST) : sorted).map((video) => (
          <li key={video.videoId}>
            <button type="button" onClick={() => openVideo(video.videoId)} className="group/video block w-full rounded-lg text-left">
              <Thumb src={video.thumbnailUrl} alt="" fit={isShort(video) ? 'contain' : 'cover'} className="transition-opacity duration-150 group-hover/video:opacity-85" />
              <span className="mt-2 line-clamp-2 text-ui-sm font-medium text-st-fg">{video.title}</span>
              <span className="mt-0.5 flex flex-wrap gap-x-3 text-ui-sm tabular-nums text-st-fg-3">
                <span>{copy.video.views(formatCount(video.views))}</span>
                {median > 0 && far.has(video.videoId) && <span>{copy.videos.times(roundRatio(video.views / median))}</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {long && !all && <Button variant="ghost" size="sm" className="-ml-2.5 mt-3" onClick={() => setAll(true)}>{common.showMore}</Button>}
    </Section>
  );
}
