import React, { useState } from 'react';
import type { PerVideoMetricsV21 } from '../../types/ctr';
import { common } from '../copy/common';
import { plan as copy } from '../copy/plan';
import { Button, cn, InfoTip } from '../ui';
import { readMeasures, type Measure } from './metrics';

/** A number, or the reason it is missing. `said`: what the header of the column already says. */
export function MeasureValue({ measure: { value, absence, weak, fromFile }, said }: { measure: Measure; said?: string }) {
  if (value === null) {
    const known = said !== undefined && said === absence?.label;
    return (
      <span className="text-ui-sm font-normal text-st-fg-3">
        {known && <span aria-hidden="true" className="hidden sm:inline">{copy.metrics.none}</span>}
        <span className={known ? 'sm:sr-only' : undefined}>{absence?.label}</span>
      </span>
    );
  }
  const note = weak ? copy.metrics.absent.tooFew : fromFile && !said ? copy.metrics.fromFile : null;
  return (
    <>
      <span className={cn('tabular-nums', weak ? 'text-st-fg-2' : 'text-st-fg')}>{value}</span>
      {note && <span className="block text-ui-xs text-st-fg-3">{note}</span>}
    </>
  );
}

export function MeasureRows({ measures }: { measures: Measure[] }) {
  return (
    <dl>
      {measures.map((measure) => {
        const info = measure.info ?? measure.absence?.hint;
        return (
          <div key={measure.key} className="flex min-h-9 items-baseline justify-between gap-6 py-1.5 text-ui">
            <dt className="flex shrink-0 items-center gap-1.5 text-st-fg-2">{measure.label}{info && <InfoTip label={measure.label}>{info}</InfoTip>}</dt>
            <dd className="min-w-0 text-right font-medium"><MeasureValue measure={measure} /></dd>
          </div>
        );
      })}
    </dl>
  );
}

/** The measures of one video: the three a creator acts on, then the rest. */
export function MeasureList({ metrics }: { metrics: PerVideoMetricsV21 }) {
  const [all, setAll] = useState(false);
  const { main, more } = readMeasures(metrics);
  return (
    <div>
      <MeasureRows measures={main} />
      {all && <MeasureRows measures={more} />}
      <Button variant="ghost" size="sm" className="-ml-2.5 mt-1" aria-expanded={all} onClick={() => setAll((was) => !was)}>
        {all ? common.showLess : common.showMore}
      </Button>
    </div>
  );
}
