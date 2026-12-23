import React from 'react';
import type { ConnectedVideoDiagnosis } from '../../types/connectedChannelAudit';
import { channel as copy } from '../copy/channel';
import { formatCount, formatTime, youtubeAt } from '../plan/format';
import { OpenRow, RowThumb } from '../plan/OpenRow';
import type { PlanVideo } from '../plan/readNumbers';
import { Point } from '../plan/Section';
import { InfoTip } from '../ui';
import { percent } from './format';

const words = copy.numbers;
const known = (value: number | null | undefined, format: (value: number) => string) => (typeof value === 'number' ? format(value) : words.none);

export interface OpportunityRowProps {
  opportunity: ConnectedVideoDiagnosis;
  image?: PlanVideo;
  peerTitle: (videoId: string) => string;
}

/** One video: what to do with it, then the numbers that say so next to similar videos. */
export function OpportunityRow({ opportunity: row, image, peerTitle }: OpportunityRowProps) {
  return (
    <OpenRow image={<RowThumb video={image} />} title={row.title} trailing={words.kinds[row.kind]}>
      <p className="text-ui font-medium text-st-fg">{row.nextAction}</p>
      <p className="mt-1 text-ui text-st-fg-2">{row.summary}</p>
      <Measures row={row} />
      <dl className="mt-4 space-y-4">
        <Point label={words.why}>{row.selectionReason}</Point>
        {row.peers.length > 0 && (
          <Point label={words.similarVideos}>
            <ul className="space-y-1">
              {row.peers.map((peer) => (
                <li key={peer.videoId} className="flex flex-wrap justify-between gap-x-4">
                  <a href={youtubeAt(peer.videoId)} target="_blank" rel="noopener noreferrer" className="min-w-0 truncate underline decoration-st-line-strong underline-offset-4 hover:text-st-fg">{peerTitle(peer.videoId)}</a>
                  <span className="flex gap-3 text-ui-sm tabular-nums text-st-fg-3">
                    <span>{percent(peer.ctr)}</span><span>{words.daysOld(peer.ageDays)}</span><span>{formatTime(peer.durationSeconds)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Point>
        )}
        {row.missingInformation.length > 0 && (
          <Point label={words.missing}><ul>{row.missingInformation.map((item) => <li key={item}>{item}</li>)}</ul></Point>
        )}
      </dl>
    </OpenRow>
  );
}

function Measures({ row }: { row: ConnectedVideoDiagnosis }) {
  const measures = [
    { label: words.impressions, yours: known(row.impressions, formatCount) },
    { label: words.ctr, yours: known(row.ctr, percent), similar: known(row.baselineCtr, percent) },
    { label: words.held, yours: known(row.averageViewPercentage, percent), similar: known(row.baselineViewPercentage, percent) },
    { label: words.traffic, yours: row.trafficBasis && row.source ? words.trafficBy(row.source, row.trafficBasis) : words.none },
  ];
  return (
    <table className="mt-4 w-full max-w-lg text-ui-sm tabular-nums">
      <thead>
        <tr className="text-st-fg-3">
          <td />
          <th scope="col" className="py-1 text-right font-normal">{words.yours}</th>
          <th scope="col" className="py-1 text-right font-normal">
            <span className="inline-flex items-center gap-1.5">{words.similar}<InfoTip label={words.similar}>{words.similarInfo}</InfoTip></span>
          </th>
        </tr>
      </thead>
      <tbody>
        {measures.map((measure) => (
          <tr key={measure.label}>
            <th scope="row" className="py-1 text-left font-normal text-st-fg-2">{measure.label}</th>
            <td className="py-1 text-right font-medium text-st-fg">{measure.yours}</td>
            <td className="py-1 text-right text-st-fg-2">{measure.similar}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
