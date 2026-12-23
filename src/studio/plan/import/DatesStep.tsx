import React from 'react';
import { plan as copy } from '../../copy/plan';
import { Badge, Field, InfoTip, Input } from '../../ui';
import { Choice, Question } from './Choice';
import { LOCALES } from './fields';
import type { AnalyticsImport } from './useAnalyticsImport';

const words = copy.import.coverage;

/** Two questions only the creator can answer. Nothing is chosen in advance. */
export function DatesStep({ flow: { dates, error } }: { flow: AnalyticsImport }) {
  const looksLike = <Badge>{words.detected}</Badge>;
  return (
    <div className="space-y-6">
      <Question title={words.dates} info={<InfoTip label={words.lifetime}>{words.lifetimeInfo}</InfoTip>}>
        <Choice name="import-dates" checked={dates.kind === 'date_range'} onChange={() => dates.setKind('date_range')} badge={dates.detected?.kind === 'date_range' && looksLike}>{words.range}</Choice>
        {dates.kind === 'date_range' && (
          <div className="grid grid-cols-2 gap-4 py-1">
            <Field label={words.from}><Input type="date" value={dates.startDate} onChange={(event) => dates.setStartDate(event.target.value)} /></Field>
            <Field label={words.to} error={dates.wrongOrder ? words.wrongOrder : undefined}><Input type="date" value={dates.endDate} onChange={(event) => dates.setEndDate(event.target.value)} /></Field>
          </div>
        )}
        <Choice name="import-dates" checked={dates.kind === 'lifetime'} onChange={() => dates.setKind('lifetime')} badge={dates.detected?.kind === 'lifetime' && looksLike}>{words.lifetime}</Choice>
      </Question>
      <Question title={words.format}>
        {LOCALES.map((code) => (
          <Choice key={code} name="import-format" checked={dates.locale === code} onChange={() => dates.setLocale(code)} badge={dates.detectedLocale === code && looksLike}>
            <span className="tabular-nums">{copy.import.locales[code].sample}</span>
            <span className="text-ui-sm text-st-fg-3">{copy.import.locales[code].label}</span>
          </Choice>
        ))}
      </Question>
      {error && <p role="alert" className="text-ui-sm text-st-danger-fg">{error}</p>}
    </div>
  );
}
