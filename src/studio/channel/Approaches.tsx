import React from 'react';
import type { PublicReference, PublicReview } from '../../types/publicChannelAudit';
import { channel as copy } from '../copy/channel';
import { Section } from '../plan/Section';
import { Thumb } from '../ui';
import { useReport } from './ReportContext';

/** The recurring ways these videos are presented, each with the videos that do it. */
export function Approaches({ approaches, references }: { approaches?: PublicReview['packagingApproaches']; references: PublicReference[] }) {
  const { openReference } = useReport();
  if (!approaches?.length) return null;
  return (
    <Section title={copy.peers.ways}>
      <ul className="grid gap-x-8 gap-y-8 sm:grid-cols-2">
        {approaches.map((approach) => (
          <li key={approach.id} className="min-w-0">
            <h3 className="text-ui font-medium text-st-fg">{approach.name}</h3>
            <p className="mt-1 text-ui-sm text-st-fg-2">{approach.difference} {approach.applicableUse} {approach.limitation}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {references.filter((row) => approach.referenceVideoIds.includes(row.videoId)).map((reference) => (
                <button key={reference.videoId} type="button" aria-label={copy.report.openVideo(reference.title)} onClick={() => openReference(reference.videoId)} className="block w-28 rounded-md">
                  <Thumb src={reference.thumbnailUrl} alt="" className="rounded-md" />
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}
