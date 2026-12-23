import React from 'react';
import type { ChannelPackagingAuditV2 } from '../../types/ctr';
import { channel as copy } from '../copy/channel';
import { cleanFact } from '../plan/format';
import { Point, Section } from '../plan/Section';
import { Disclosure, Thumb } from '../ui';
import { useReport } from './ReportContext';

const SIDES = Object.keys(copy.videos.promises) as Array<keyof typeof copy.videos.promises>;

/** What already works, with the video that shows it, and what the channel promises. */
export function ToKeep({ audit }: { audit: ChannelPackagingAuditV2 }) {
  const { find, openVideo } = useReport();
  const review = audit.publicReview;
  const strengths = review?.strengths ?? [];
  const promise = review?.promise;
  if (!strengths.length && !promise) return null;
  return (
    <Section title={copy.videos.keep}>
      <ul className="space-y-4">
        {strengths.map((strength) => {
          const proof = strength.evidence.map((item) => ({ video: find(item.videoId), index: item.observationIndex })).find((row) => row.video);
          const fact = proof?.video?.observed?.[proof.index];
          return (
            <li key={strength.text} className="flex items-center gap-4">
              {proof?.video && (
                <button type="button" aria-label={copy.report.openVideo(proof.video.title)} onClick={() => openVideo(proof.video!.videoId)} className="w-28 shrink-0 rounded-md">
                  <Thumb src={proof.video.thumbnailUrl} alt="" className="rounded-md" />
                </button>
              )}
              <div className="min-w-0">
                <p className="text-ui font-medium text-st-fg">{strength.text}</p>
                {fact && <p className="mt-0.5 text-ui-sm text-st-fg-2">{cleanFact(fact)}</p>}
              </div>
            </li>
          );
        })}
      </ul>
      {promise?.assessment && (
        <Disclosure summary={copy.videos.promise} className="mt-3">
          <p className="mb-4 text-ui text-st-fg">{promise.assessment}</p>
          <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {SIDES.map((side) => promise[side] && <Point key={side} label={copy.videos.promises[side]}>{promise[side]}</Point>)}
          </dl>
        </Disclosure>
      )}
    </Section>
  );
}
