import React from 'react';
import type { AnalyticsImportDetectedColumn, AnalyticsImportField } from '../../../types/ctr';
import { plan as copy } from '../../copy/plan';
import { Disclosure, InfoTip, Select } from '../../ui';
import { IMPORT_FIELDS, recognizedColumns } from './fields';
import type { AnalyticsImport } from './useAnalyticsImport';

const words = copy.import.mapping;
const fields = copy.import.fields;

/** The columns that need an answer first; the recognized ones stay one click away. The warnings of the file only list the same columns. */
export function ColumnsStep({ flow }: { flow: AnalyticsImport }) {
  const { analysis, columns } = flow;
  if (!analysis) return null;
  const found = recognizedColumns(analysis);
  const all = analysis.detectedColumns ?? [];
  const toCheck = all.filter(({ index }) => !found[index]);
  const recognized = all.filter(({ index }) => found[index]);
  const row = (column: AnalyticsImportDetectedColumn) => (
    <ColumnRow key={column.index} column={column} value={columns.assignments[column.index]} onChange={(field) => columns.assign(column.index, field)} />
  );
  return (
    <div className="space-y-5">
      {toCheck.length > 0 && (
        <section>
          <h3 className="mb-1 flex items-center gap-1.5 text-ui font-medium text-st-fg">
            {words.toCheck}
            <InfoTip label={words.about}>
              <span className="block space-y-1.5">
                {IMPORT_FIELDS.map((field) => <span key={field} className="block"><b className="font-medium">{fields[field].label}</b> {fields[field].hint}</span>)}
              </span>
            </InfoTip>
          </h3>
          <ul>{toCheck.map(row)}</ul>
        </section>
      )}
      {recognized.length > 0 && (
        <Disclosure summary={words.recognized(recognized.length)} defaultOpen={!toCheck.length}>
          <ul>{recognized.map(row)}</ul>
        </Disclosure>
      )}
      {!columns.usable && <p role="status" className="text-ui-sm text-st-warning-fg">{words.needed}</p>}
    </div>
  );
}

function ColumnRow({ column, value, onChange }: { column: AnalyticsImportDetectedColumn; value?: AnalyticsImportField; onChange: (field?: AnalyticsImportField) => void }) {
  return (
    <li className="flex items-center gap-4 py-2">
      <span className="min-w-0 flex-1">
        <span className="block truncate text-ui text-st-fg">{column.header}</span>
        {Boolean(column.sampleValues?.length) && <span className="block truncate text-ui-sm tabular-nums text-st-fg-3">{column.sampleValues!.slice(0, 3).join(', ')}</span>}
      </span>
      <div className="w-44 shrink-0 sm:w-52">
        <Select
          aria-label={words.choice(column.header)}
          value={value ?? ''}
          onChange={(event) => onChange((event.target.value || undefined) as AnalyticsImportField | undefined)}
        >
          <option value="">{words.skip}</option>
          {IMPORT_FIELDS.map((field) => <option key={field} value={field}>{fields[field].label}</option>)}
        </Select>
      </div>
    </li>
  );
}
