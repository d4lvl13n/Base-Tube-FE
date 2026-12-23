import React from 'react';
import type { ChannelPackagingAuditV2 } from '../../types/ctr';
import { channel as copy } from '../copy/channel';
import { formatDay } from '../plan/format';
import { Section } from '../plan/Section';
import { Disclosure, Notice } from '../ui';
import { ConnectedHistory } from './ConnectedHistory';
import { OpportunityRow } from './OpportunityRow';
import { useReport } from './ReportContext';

const words = copy.numbers;

/** With the creator's own numbers: which videos need attention first, and why each one. */
export function ConnectedOpportunities({ audit }: { audit: ChannelPackagingAuditV2 }) {
  const { find } = useReport();
  const analysis = audit.connectedAnalysis;
  if (!analysis) return null;
  const selected = analysis.videos.filter((video) => video.selected);
  const { start, end } = analysis.window;
  return (
    <Section title={words.title} info={words.info(formatDay(analysis.asOf))} aside={words.period(formatDay(start), formatDay(end))}>
      {(!analysis.comparisonsEnabled || analysis.selectionMode === 'public_fallback') && (
        <Notice className="mb-4">
          {!analysis.comparisonsEnabled && <p>{words.noComparison}</p>}
          {analysis.selectionMode === 'public_fallback' && <p>{words.publicSample}</p>}
        </Notice>
      )}
      <ul>
        {selected.map((video) => (
          <OpportunityRow
            key={video.videoId}
            opportunity={video}
            image={find(video.videoId)}
            peerTitle={(id) => analysis.videos.find((row) => row.videoId === id)?.title || id}
          />
        ))}
      </ul>
      <div className="mt-4">
        {analysis.history && <ConnectedHistory history={analysis.history} />}
        {analysis.limitations.length > 0 && (
          <Disclosure summary={words.limits}>
            <ul className="list-disc space-y-1 pl-5 text-ui-sm text-st-fg-2">{analysis.limitations.map((item) => <li key={item}>{item}</li>)}</ul>
          </Disclosure>
        )}
      </div>
    </Section>
  );
}
