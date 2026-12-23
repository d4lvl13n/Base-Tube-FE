import React from 'react';
import { ExternalLink } from 'lucide-react';
import type { PublicReference } from '../../types/publicChannelAudit';
import { channel as copy } from '../copy/channel';
import { cleanFact, formatCount, formatTime } from '../plan/format';
import { Point } from '../plan/Section';
import { buttonClass, Sheet, Thumb } from '../ui';
import { Comparison } from './Comparison';
import { ratioText } from './referenceText';
import { useReport } from './ReportContext';

const words = copy.peers;

/** One video of another channel: what to take from it, and how its views were compared. */
export function ReferenceSheet({ reference, onClose }: { reference?: PublicReference; onClose: () => void }) {
  return (
    <Sheet open={Boolean(reference)} onOpenChange={(open) => { if (!open) onClose(); }} size="lg" className="[overflow-wrap:anywhere]" title={reference?.title ?? ''}>
      {reference && <ReferenceDetails reference={reference} />}
    </Sheet>
  );
}

function ReferenceDetails({ reference }: { reference: PublicReference }) {
  const { audit, titleOf } = useReport();
  const transfer = audit.publicReview?.referenceTransfers?.find((row) => row.videoId === reference.videoId) ?? reference.transfer;
  const { selection } = reference;
  const facts = [
    reference.channelTitle,
    typeof reference.channelSubscribers === 'number' ? words.subscribers(formatCount(reference.channelSubscribers)) : '',
    words.views(formatCount(reference.viewCount)),
    reference.publishedText ?? '',
    formatTime(reference.durationSeconds),
  ].filter(Boolean);
  return (
    <div className="space-y-6">
      <Thumb src={reference.thumbnailUrl} alt={reference.title} eager />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex min-w-0 flex-wrap gap-x-4 text-ui-sm tabular-nums text-st-fg-2">{facts.map((fact) => <span key={fact}>{fact}</span>)}</p>
        <a href={reference.url} target="_blank" rel="noopener noreferrer" className={buttonClass({ size: 'sm' })}>{copy.report.watch}<ExternalLink aria-hidden="true" /></a>
      </div>
      <dl className="space-y-5">
        <Point label={words.take} strong>{transfer?.aspect ?? reference.relevance}</Point>
        {transfer?.limitation && <Point label={words.limit}>{transfer.limitation}</Point>}
        {reference.observed.length > 0 && (
          <Point label={words.seen}><ul className="space-y-1">{reference.observed.map((fact) => <li key={fact}>{cleanFact(fact)}</li>)}</ul></Point>
        )}
        {selection && (
          <Point label={words.chosen}>
            <p>{selection.reason}</p>
            <p>“{selection.viewing.basis}”</p>
            {selection.matchedCreatorVideoIds.length > 0 && <p>{words.like(selection.matchedCreatorVideoIds.map((id) => `“${titleOf(id)}”`).join(', '))}</p>}
          </Point>
        )}
        <Point label={words.compared}><p className="font-medium text-st-fg">{ratioText(reference)}</p><p>{reference.baseline.caveat}</p></Point>
      </dl>
      <Comparison baseline={reference.baseline} />
    </div>
  );
}
