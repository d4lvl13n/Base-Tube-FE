import React from 'react';
import type { AnalyticsImportField } from '../../../types/ctr';
import { plan as copy } from '../../copy/plan';
import { Button, Disclosure, Notice, Row, Rows } from '../../ui';
import { describeCoverage } from './fields';
import type { AnalyticsImport } from './useAnalyticsImport';

const words = copy.import.review;
/** `2 rows: not in channel` in plain words; a line it does not know stays as it came. */
const plain = (line: string) => line.replace(/: ([a-z ]+)$/, (all, reason) => (words.reasons[reason] ? `: ${words.reasons[reason]}` : all));

/** What was read from the file. Nothing is saved yet: a silent import that lost half the rows would be worse than none. */
export function ReviewStep({ flow }: { flow: AnalyticsImport }) {
  const { result, columns, error } = flow;
  if (!result) return null;
  const skipped = result.rejectedRows ?? 0;
  const read = (Object.values(columns.assignments).filter(Boolean) as AnalyticsImportField[]).filter((field) => field !== 'videoId');
  return (
    <div className="space-y-4">
      {!result.matchedRows && <Notice tone="warning">{words.nothing}</Notice>}
      <Rows>
        <Row label={words.matched}>{result.matchedRows ?? 0}</Row>
        <Row label={words.dates}>{describeCoverage(result.coverage)}</Row>
        <Row label={words.read}>
          <ul className="space-y-0.5">
            {read.map((field) => {
              const { label } = copy.import.fields[field];
              const unit = result.units?.[field];
              return <li key={field}>{unit ? words.withUnit(label, words.units[unit] ?? unit) : label}</li>;
            })}
          </ul>
          <Button variant="ghost" size="sm" className="-mr-2.5 mt-1" onClick={() => flow.go('mapping')}>{words.columns}</Button>
        </Row>
      </Rows>
      {skipped > 0 && (
        <Disclosure summary={words.skipped} value={skipped} className="border-t">
          <ul className="space-y-1 text-ui-sm text-st-fg-2">
            {(result.rejectionSamples?.length ? result.rejectionSamples : [words.skippedDefault]).map((line, index) => <li key={index}>{plain(line)}</li>)}
          </ul>
        </Disclosure>
      )}
      {error && <p role="alert" className="text-ui-sm text-st-danger-fg">{error}</p>}
    </div>
  );
}
