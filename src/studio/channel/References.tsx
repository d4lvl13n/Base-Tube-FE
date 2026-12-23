import React from 'react';
import type { PublicReference, PublicReview } from '../../types/publicChannelAudit';
import { channel as copy } from '../copy/channel';
import { formatCount } from '../plan/format';
import { Section } from '../plan/Section';
import { Thumb } from '../ui';
import { ratioText } from './referenceText';
import { useReport } from './ReportContext';

export interface ReferencesProps {
  references: PublicReference[];
  /** What to take from each one, written by the audit. */
  transfers?: PublicReview['referenceTransfers'];
}

/** The videos chosen as models. A card opens what to take from it and how its views were compared. */
export function References({ references, transfers }: ReferencesProps) {
  const { openReference } = useReport();
  if (!references.length) return null;
  return (
    <Section title={copy.peers.title} info={copy.peers.info}>
      <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {references.map((reference) => {
          const lesson = transfers?.find((row) => row.videoId === reference.videoId)?.aspect ?? reference.relevance;
          return (
            <li key={reference.videoId}>
              <button type="button" onClick={() => openReference(reference.videoId)} className="group/ref block w-full rounded-lg text-left">
                <Thumb src={reference.thumbnailUrl} alt="" className="transition-opacity duration-150 group-hover/ref:opacity-85" />
                <span className="mt-2.5 block text-ui font-medium text-st-fg">{reference.title}</span>
                <span className="mt-0.5 flex flex-wrap gap-x-3 text-ui-sm tabular-nums text-st-fg-3">
                  <span>{reference.channelTitle}</span>
                  <span>{copy.peers.views(formatCount(reference.viewCount))}</span>
                </span>
                {reference.baseline.ratio !== null && <span className="mt-1.5 block text-ui-sm font-medium text-st-fg">{ratioText(reference)}</span>}
                {lesson && <span className="mt-1 block text-ui-sm text-st-fg-2">{lesson}</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
