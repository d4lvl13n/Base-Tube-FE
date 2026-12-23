import React from 'react';
import type { AuditExperimentTracking, AuditTestResult, AuditTestStatus } from '../../types/connectedChannelAudit';
import { plan as copy } from '../copy/plan';
import { Button, Disclosure, Field, Input, Segmented, Textarea } from '../ui';
import { formatDay } from './format';
import { testState, useTestForm } from './trackingForm';

const words = copy.tracking;
const optionsOf = <T extends string>(labels: Record<T, string>) => (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));
const STATUSES = optionsOf<AuditTestStatus>(words.statuses);
const RESULTS = optionsOf<AuditTestResult>(words.results);

/** One line of states; the questions that belong to the state appear under it. */
export function TestForm({ auditId, experimentId, saved, onSaved }: { auditId: number; experimentId: string; saved?: AuditExperimentTracking; onSaved: (rows: AuditExperimentTracking[]) => void }) {
  const { fields, set, save, phase } = useTestForm(auditId, experimentId, saved, onSaved);
  const { status, result } = fields;
  const busy = phase === 'saving';
  const done = status === 'completed';
  return (
    <form className="max-w-md space-y-4" onSubmit={(event) => { event.preventDefault(); void save(); }}>
      <Segmented block label={words.status} value={status} options={STATUSES} disabled={busy} onChange={(next) => set({ status: next })} />
      {(status === 'running' || done) && (
        <div className="grid grid-cols-2 gap-4">
          <Field label={words.started}><Input type="date" required disabled={busy} value={fields.startDate} onChange={(event) => set({ startDate: event.target.value })} /></Field>
          {done && <Field label={words.ended}><Input type="date" required disabled={busy} min={fields.startDate || undefined} value={fields.endDate} onChange={(event) => set({ endDate: event.target.value })} /></Field>}
        </div>
      )}
      {done && (
        <div>
          <p aria-hidden="true" className="mb-1.5 text-ui-sm font-medium text-st-fg">{words.result}</p>
          <Segmented block label={words.result} value={result} options={RESULTS} disabled={busy} onChange={(next) => set({ result: next })} />
        </div>
      )}
      {done && result === 'winner' && (
        <Field label={words.winner}><Input required maxLength={100} disabled={busy} placeholder={words.winnerExample} value={fields.winner} onChange={(event) => set({ winner: event.target.value })} /></Field>
      )}
      <Field label={words.notes}><Textarea rows={2} maxLength={600} disabled={busy} value={fields.note} onChange={(event) => set({ note: event.target.value })} /></Field>
      <div className="flex min-h-9 items-center gap-3">
        <Button type="submit" loading={busy}>{words.save}</Button>
        {phase === 'saved' && <p role="status" className="text-ui-sm text-st-success-fg">{words.saved}</p>}
        {phase === 'failed' && <p role="alert" className="text-ui-sm text-st-danger-fg">{words.failed}</p>}
      </div>
      {Boolean(saved?.events.length) && (
        <Disclosure summary={words.history}>
          <ul className="space-y-1.5 text-ui-sm text-st-fg-2">
            {saved!.events.map((event, index) => (
              <li key={index} className="flex gap-4">
                <span className="w-14 shrink-0 tabular-nums text-st-fg-3">{formatDay(event.recordedAt)}</span>
                <span className="min-w-0">{testState(event)}{event.note && <span className="block text-st-fg-3">{event.note}</span>}</span>
              </li>
            ))}
          </ul>
        </Disclosure>
      )}
    </form>
  );
}
