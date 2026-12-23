import React from 'react';
import type { ChannelPackagingAudit } from '../../types/ctr';
import { channel as copy } from '../copy/channel';
import { formatCount, isShort } from '../plan/format';
import { Section } from '../plan/Section';
import { Notice, Page, Thumb } from '../ui';
import type { ReportProps } from './Report';
import { ReportHeader } from './ReportHeader';

/** A report saved before the current audit: shown word for word as it was, nothing recomputed. */
export function LegacyReport({ audit, onReset, onRerun, rerunning }: ReportProps<ChannelPackagingAudit>) {
  const { channel, headline, perVideo = [] } = audit;
  return (
    <Page width="medium" className="[overflow-wrap:anywhere]">
      <ReportHeader channel={channel ?? { title: '' }} onReset={onReset} onRerun={onRerun} rerunning={rerunning} />
      <Notice className="mt-6"><p>{copy.legacy.old}</p></Notice>
      {headline && <p className="mt-8 text-heading font-semibold text-st-fg">{headline}</p>}
      {perVideo.length > 0 && (
        <Section title={copy.legacy.videos} className="mt-10">
          <ul className="space-y-8">
            {perVideo.map((video, index) => (
              <li key={video.videoId || index} className="grid gap-x-6 gap-y-3 sm:grid-cols-[14rem_minmax(0,1fr)]">
                <Thumb src={video.thumbnailUrl} alt="" fit={isShort(video) ? 'contain' : 'cover'} />
                <div className="min-w-0">
                  <h3 className="text-ui font-medium text-st-fg">
                    {video.videoUrl
                      ? <a href={video.videoUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">{video.title}</a>
                      : video.title}
                  </h3>
                  <p className="text-ui-sm tabular-nums text-st-fg-3">{copy.video.views(formatCount(video.views))}</p>
                  {video.fix && <p className="mt-2 text-ui text-st-fg">{video.fix}</p>}
                  {Boolean(video.issues?.length) && <ul className="mt-2 space-y-1 text-ui-sm text-st-fg-2">{video.issues!.map((issue) => <li key={issue}>{issue}</li>)}</ul>}
                </div>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </Page>
  );
}
