import React from 'react';
import type { PeerComparison } from '../../types/ctr';
import { plan as copy } from '../copy/plan';
import { Thumb } from '../ui';
import { formatCount, youtubeUrl } from './format';
import type { PlanVideo } from './readNumbers';

const Side = ({ href, image, headline, title, children }: { href: string; image: string; headline: string; title: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="group/peer block min-w-0">
    <Thumb src={image} alt="" />
    <span className="mt-2 block text-ui-sm font-medium text-st-fg">{headline}</span>
    <span className="mt-0.5 block truncate text-ui-sm text-st-fg-2 group-hover/peer:text-st-fg">{title}</span>
    <span className="flex flex-wrap gap-x-3 text-ui-sm tabular-nums text-st-fg-3">{children}</span>
  </a>
);

/** Their video against yours on the same topic. */
export function PeerVideo({ peer, yours }: { peer: PeerComparison; yours?: PlanVideo }) {
  return (
    <div className="space-y-4">
      <div className="grid max-w-xl grid-cols-2 gap-4">
        <Side href={peer.url} image={peer.thumbnailUrl} headline={copy.peer.times(peer.multiple)} title={peer.title}>
          <span>{peer.channelTitle}</span>
          <span>{copy.subscribers(formatCount(peer.channelSubscribers))}</span>
          <span>{copy.views(formatCount(peer.views))}</span>
        </Side>
        {yours && (
          <Side href={youtubeUrl(yours)} image={yours.thumbnailUrl} headline={copy.peer.yours(formatCount(peer.yourMedianViews))} title={yours.title}>
            <span>{copy.views(formatCount(yours.views))}</span>
          </Side>
        )}
      </div>
      {peer.channelRecent.length > 0 && (
        <div className="text-ui-sm">
          <p className="text-st-fg-3">{copy.peer.also(peer.channelTitle)}</p>
          <ul className="mt-1 max-w-xl">
            {peer.channelRecent.map((video, index) => (
              <li key={video.url || index}>
                <a href={video.url} target="_blank" rel="noopener noreferrer" className="flex justify-between gap-4 rounded py-1 text-st-fg-2 transition-colors duration-150 hover:text-st-fg">
                  <span className="min-w-0 truncate">{video.title}</span>
                  <span className="shrink-0 tabular-nums">{copy.views(formatCount(video.views))}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
