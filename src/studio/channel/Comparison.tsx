import React from 'react';
import type { BaselineVideo, PublicReference } from '../../types/publicChannelAudit';
import { channel as copy } from '../copy/channel';
import { formatCount, formatTime } from '../plan/format';
import { Disclosure } from '../ui';
import { day, listed } from './format';
import { comparisonRules } from './referenceText';

const words = copy.peers;
const right = 'whitespace-nowrap py-1 pl-4 text-right';

/** The very videos behind the ratio, so it can be checked. */
export function Comparison({ baseline }: { baseline: PublicReference['baseline'] }) {
  const { provenance } = baseline;
  if (!provenance) return baseline.ratio === null ? null : <p className="text-ui-sm text-st-fg-2">{words.notKept}</p>;
  return (
    <Disclosure summary={words.members(provenance.members.length)}>
      <div className="space-y-4 text-ui-sm text-st-fg-2">
        <div>
          <p>{words.snapshot(day(provenance.asOf), baseline.medianViews === null ? null : formatCount(baseline.medianViews))}</p>
          {comparisonRules(provenance).map((line) => <p key={line}>{line}</p>)}
        </div>
        <div className="st-scroll-x">
          <table className="w-full min-w-[26rem] tabular-nums">
            <thead>
              <tr className="text-left text-st-fg-3">
                <th scope="col" className="py-1 font-normal">{words.video}</th>
                <th scope="col" className={`${right} font-normal`}>{words.viewsColumn}</th>
                <th scope="col" className={`${right} font-normal`}>{words.published}</th>
                <th scope="col" className={`${right} font-normal`}>{words.length}</th>
              </tr>
            </thead>
            <tbody>{provenance.members.map((video) => <Member key={video.videoId} video={video} />)}</tbody>
          </table>
        </div>
        {provenance.excluded.length > 0 && (
          <div>
            <p className="text-st-fg">{words.excluded(provenance.excluded.length)}</p>
            <ul className="mt-1 space-y-1">{provenance.excluded.map(({ video, reasons }) => <li key={video.videoId}>{video.title}: {listed(reasons)}</li>)}</ul>
          </div>
        )}
      </div>
    </Disclosure>
  );
}

const Member = ({ video }: { video: BaselineVideo }) => (
  <tr>
    <td className="py-1"><a href={video.url} target="_blank" rel="noopener noreferrer" className="line-clamp-1 text-st-fg hover:underline">{video.title}</a></td>
    <td className={right}>{formatCount(video.viewCount)}</td>
    <td className={right}>{day(video.publishedAt) || video.publishedText || words.unknown}</td>
    <td className={right}>{formatTime(video.durationSeconds) || words.unknown}</td>
  </tr>
);
