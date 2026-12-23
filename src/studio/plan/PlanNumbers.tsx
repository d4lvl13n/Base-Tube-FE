import React from 'react';
import type { ChannelPackagingAuditV2 } from '../../types/ctr';
import { plan as copy } from '../copy/plan';
import { FormatTable } from './FormatTable';
import { formatPace } from './format';
import { OpenRow, RowThumb } from './OpenRow';
import { hasFormats, type NumberFinding } from './readPlan';
import { Point, Section } from './Section';
import { usePlan } from './usePlan';

/** The public numbers: which kind of video gets the most views, and what follows from it. */
export function PlanNumbers({ audit }: { audit: ChannelPackagingAuditV2 }) {
  const { numbers, numberFindings, find } = usePlan(audit);
  const formats = hasFormats(numbers);
  if (!formats && !numberFindings.length) return null;
  const isPublic = !audit.perVideo?.some((video) => video.metrics);
  const info = [copy.numbers.info(numbers.sampleSize), isPublic && copy.numbers.privateData].filter(Boolean).join(' ');
  return (
    <div className="space-y-10">
      {formats && <Section title={copy.numbers.formats} info={info}><FormatTable numbers={numbers} find={find} /></Section>}
      {numberFindings.length > 0 && (
        <Section title={copy.numbers.findings} info={formats ? undefined : info}>
          <ul>{numberFindings.map((finding) => <FindingRow key={finding.headline} finding={finding} />)}</ul>
        </Section>
      )}
    </div>
  );
}

const FindingRow = ({ finding }: { finding: NumberFinding }) => (
  <OpenRow image={<RowThumb video={finding.videos[0]} />} title={finding.headline}>
    {finding.lines.length > 0 && <div className="space-y-1 text-ui text-st-fg-2">{finding.lines.map((line) => <p key={line}>{line}</p>)}</div>}
    {finding.action && <dl className="mt-3"><Point label={copy.videos.nextVideo} strong>{finding.action}</Point></dl>}
    {finding.videos.length > 0 && (
      <ul className="mt-4 text-ui-sm">
        {finding.videos.map((video) => (
          <li key={video.videoId} className="flex justify-between gap-4 py-1 text-st-fg-2">
            <span className="min-w-0 truncate">{video.title}</span>
            {typeof video.viewsPerMonth === 'number' && <span className="shrink-0 tabular-nums">{copy.viewsAMonth(formatPace(video.viewsPerMonth))}</span>}
          </li>
        ))}
      </ul>
    )}
  </OpenRow>
);
