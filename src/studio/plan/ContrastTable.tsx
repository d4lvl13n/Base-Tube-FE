import React from 'react';
import { plan as copy } from '../copy/plan';
import type { Contrast } from './readPlan';

/** The best video against the usual one, point by point. Two columns at every width. */
export function ContrastTable({ rows }: { rows: Contrast[] }) {
  return (
    <table className="w-full table-fixed border-collapse text-left text-ui">
      <thead>
        <tr className="text-ui-sm text-st-fg-3">
          <th scope="col" className="p-0 pb-2 pr-4 font-normal sm:pr-8">{copy.videos.contrastBest}</th>
          <th scope="col" className="p-0 pb-2 font-normal">{copy.videos.contrastUsual}</th>
        </tr>
      </thead>
      {rows.map((row) => (
        <tbody key={row.key} className="border-t border-st-line align-top">
          <tr><th scope="rowgroup" colSpan={2} className="p-0 pt-4 font-medium text-st-fg">{row.dimension}</th></tr>
          <tr>
            <td className="p-0 pb-1 pr-4 pt-1 text-st-fg sm:pr-8">{row.best}</td>
            <td className="p-0 pb-1 pt-1 text-st-fg-2">{row.usual}</td>
          </tr>
          <tr><td colSpan={2} className="p-0 pb-4 text-ui-sm text-st-fg-3">{row.why}</td></tr>
        </tbody>
      ))}
    </table>
  );
}
