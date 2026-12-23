import React from 'react';
import type { ChannelPackagingAuditV2 } from '../../types/ctr';
import { plan as copy } from '../copy/plan';
import { Thumb } from '../ui';
import { formatCount } from './format';
import type { OtherVideo } from './readPlan';
import { Section } from './Section';
import { usePlan } from './usePlan';

/** Videos of other channels on the same topics, and what to take from each. */
export function PlanPeers({ audit }: { audit: ChannelPackagingAuditV2 }) {
  const { others } = usePlan(audit);
  if (!others.length) return null;
  return (
    <Section title={copy.peer.title}>
      <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {others.map((video, index) => <li key={video.videoUrl || index}><OtherCard video={video} /></li>)}
      </ul>
    </Section>
  );
}

const OtherCard = ({ video }: { video: OtherVideo }) => (
  <a href={video.videoUrl || undefined} target="_blank" rel="noopener noreferrer" className="group/other block">
    <Thumb src={video.thumbnailUrl} alt="" className="transition-opacity duration-150 group-hover/other:opacity-85" />
    <span className="mt-2.5 block text-ui font-medium text-st-fg">{video.title}</span>
    <span className="mt-0.5 flex flex-wrap gap-x-3 text-ui-sm tabular-nums text-st-fg-3">
      <span>{video.channelTitle}</span>
      <span>{copy.subscribers(formatCount(video.subscribers))}</span>
      <span>{copy.views(formatCount(video.views))}</span>
    </span>
    {video.whyInteresting && <span className="mt-1.5 block text-ui-sm text-st-fg-2">{video.whyInteresting}</span>}
  </a>
);
