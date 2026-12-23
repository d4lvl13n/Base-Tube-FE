import React from 'react';
import type { PublicStatGroup } from '../../types/publicChannelAudit';
import { plan as copy } from '../copy/plan';
import { Thumb } from '../ui';
import { formatCount, formatPace, isShort, youtubeUrl } from './format';
import type { FindVideo, PlanNumbersModel } from './readNumbers';

const numberCell = 'w-[5.5rem] py-2 pl-3 pr-0 text-right tabular-nums sm:w-40';

/** Shorts against long videos, then the formats of the long ones, the fastest first. */
export function FormatTable({ numbers: { shorts, long, formats }, find }: { numbers: PlanNumbersModel; find: FindVideo }) {
  const both = shorts && long;
  return (
    <table aria-label={copy.numbers.formats} className="w-full border-collapse text-left text-ui">
      <thead>
        <tr className="text-ui-sm text-st-fg-3">
          <th scope="col" className="p-0 pb-1 font-normal">{copy.numbers.format}</th>
          <th scope="col" className="p-0 pb-1 pl-3 text-right align-bottom font-normal">{copy.numbers.aMonth}</th>
          <th scope="col" className="p-0 pb-1 pl-3 text-right align-bottom font-normal">{copy.numbers.perVideo}</th>
        </tr>
      </thead>
      {both && (
        <tbody>
          <FormatRow label={copy.numbers.shorts} group={shorts} find={find} />
          <FormatRow label={copy.numbers.long} group={long} find={find} />
        </tbody>
      )}
      {formats.length > 0 && (
        <tbody>
          {both && <tr><th scope="rowgroup" colSpan={3} className="p-0 pb-1 pt-6 text-ui-sm font-normal text-st-fg-3">{copy.numbers.longByFormat}</th></tr>}
          {formats.map((format) => <FormatRow key={format.key} label={format.label} group={format} find={find} />)}
        </tbody>
      )}
    </table>
  );
}

function FormatRow({ label, group, find }: { label: string; group: PublicStatGroup; find: FindVideo }) {
  const best = find(group.bestVideoId);
  const pace = group.medianViewsPerMonth;
  return (
    <tr>
      <th scope="row" className="px-0 py-2 font-normal">
        <span className="flex items-center gap-3 sm:gap-4">
          {best ? (
            <a href={youtubeUrl(best)} target="_blank" rel="noopener noreferrer" aria-label={copy.watchOn(best.title)} className="shrink-0 rounded-md">
              <Thumb src={best.thumbnailUrl} alt="" fit={isShort(best) ? 'contain' : 'cover'} className="w-16 rounded-md sm:w-20" />
            </a>
          ) : <Thumb alt="" className="w-16 shrink-0 rounded-md sm:w-20" />}
          <span className="min-w-0">
            <span className="block font-medium text-st-fg">{label}</span>
            {/* A median of one or two videos is hardly one: that is worth saying. */}
            {group.count > 0 && group.count < 3 && <span className="block text-ui-sm text-st-fg-3">{copy.numbers.only(group.count)}</span>}
          </span>
        </span>
      </th>
      <td className={`${numberCell} font-medium text-st-fg`}>{typeof pace === 'number' ? formatPace(pace) : <span className="font-normal text-st-fg-3">{copy.numbers.noDates}</span>}</td>
      <td className={`${numberCell} text-st-fg-2`}>{formatCount(group.medianViews)}</td>
    </tr>
  );
}
