import React, { useState } from 'react';
import { hubBusiness } from '../../copy/hubBusiness';
import type { DateRange } from '../../../types/creatorBusiness';
import { Button, Dialog, Field, Input, Select } from '../../ui';
import { addDays, customRangeError, periodLabel, PRESETS, utcToday, type PeriodPreset } from './businessPeriod';
import type { BusinessScope } from './useBusinessScope';

const words = hubBusiness.period;
/** Not a period: it opens the two dates, also when dates are already chosen. */
const CHOOSE = 'choose';

/** Which days the page shows. `range` is what the API answered: it names the first day of all time. */
export function PeriodFilter({ scope, range }: { scope: BusinessScope; range?: DateRange | null }) {
  const [choosing, setChoosing] = useState(false);
  const { period } = scope;
  const custom = period.preset === 'custom';
  const labelOf = (preset: PeriodPreset, label: string) =>
    preset === period.preset ? periodLabel(period, undefined, range?.allTime ? range.from : null) : label;

  const change = (value: string) => {
    if (value === CHOOSE) setChoosing(true);
    else if (value !== 'custom') scope.setPreset(value as Exclude<PeriodPreset, 'custom'>);
  };
  return (
    <>
      <Select aria-label={words.label} value={period.preset} onChange={(event) => change(event.target.value)} className="w-auto max-w-full">
        {PRESETS.map(({ value, label }) => <option key={value} value={value}>{labelOf(value, label)}</option>)}
        {custom && <option value="custom">{periodLabel(period)}</option>}
        <option value={CHOOSE}>{words.choose}</option>
      </Select>
      <ChooseDates open={choosing} onClose={() => setChoosing(false)} scope={scope} />
    </>
  );
}

/** Two days to pick. The dialog starts from the days on screen. */
function ChooseDates({ open, onClose, scope }: { open: boolean; onClose: () => void; scope: BusinessScope }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()} size="sm" title={words.choose}>
      <DatesForm scope={scope} onDone={onClose} />
    </Dialog>
  );
}

function DatesForm({ scope, onDone }: { scope: BusinessScope; onDone: () => void }) {
  const today = utcToday();
  const [from, setFrom] = useState(scope.period.from ?? '');
  const [to, setTo] = useState(scope.period.to ?? today);
  const [error, setError] = useState<string | null>(null);
  // In the viewer's own time zone it may already be the next day.
  const latest = addDays(today, 1);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const problem = customRangeError(from, to, today);
    setError(problem);
    if (problem) return;
    scope.setCustom(from, to);
    onDone();
  };
  return (
    <form noValidate onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={words.from} info={words.utc}>
          <Input type="date" value={from} max={latest} aria-invalid={error ? true : undefined} onChange={(event) => setFrom(event.target.value)} />
        </Field>
        <Field label={words.to}>
          <Input type="date" value={to} max={latest} aria-invalid={error ? true : undefined} onChange={(event) => setTo(event.target.value)} />
        </Field>
      </div>
      {error && <p role="alert" className="text-ui-xs text-st-danger-fg">{error}</p>}
      <div className="flex justify-end"><Button type="submit" variant="solid" className="max-sm:w-full">{words.apply}</Button></div>
    </form>
  );
}
