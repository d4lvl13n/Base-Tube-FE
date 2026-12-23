import React from 'react';
import type { UnderstandingEvidence } from '../../types/ctr';
import { Thumb } from '../ui';
import { formatTime, isShort, youtubeAt } from './format';
import type { PlanModel } from './readPlan';

/**
 * The moment that proves a point: a quote or a frame, opening the video at that second.
 * `inVideo`: it stands under its own video, whose title and thumbnail are not repeated.
 */
export function Evidence({ item, model, inVideo = false }: { item: UnderstandingEvidence; model: PlanModel; inVideo?: boolean }) {
  const video = model.find(item.videoId);
  const time = formatTime(item.atSeconds);
  const title = inVideo ? '' : model.titleOf(item.videoId);
  const image = item.image || (inVideo ? undefined : video?.thumbnailUrl);
  return (
    <a
      href={youtubeAt(item.videoId, item.atSeconds)}
      target="_blank"
      rel="noopener noreferrer"
      className="-mx-2 flex gap-4 rounded-lg p-2 transition-colors duration-150 hover:bg-st-fill"
    >
      {image ? (
        <Thumb src={image} alt="" fit={video && isShort(video) ? 'contain' : 'cover'} className="w-28 shrink-0 self-start rounded-md sm:w-36">
          {time && <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 text-ui-xs font-medium tabular-nums text-st-fg">{time}</span>}
        </Thumb>
      ) : time && <span className="w-9 shrink-0 pt-0.5 text-ui-sm tabular-nums text-st-fg-3">{time}</span>}
      <span className="min-w-0 space-y-1 text-ui-sm">
        {item.quote && <span className="block text-ui text-st-fg">“{item.quote}”</span>}
        {item.note && <span className="block text-st-fg-2">{item.note}</span>}
        {title && <span className="block text-st-fg-3">{title}</span>}
      </span>
    </a>
  );
}

export const EvidenceList = ({ items, model }: { items: UnderstandingEvidence[]; model: PlanModel }) => (
  <ul className="space-y-1">{items.map((item) => <li key={item.id}><Evidence item={item} model={model} /></li>)}</ul>
);
