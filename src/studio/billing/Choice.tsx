import React from 'react';
import { cn } from '../ui';

export interface ChoiceProps {
  /** Shared by the choices of one group. */
  name: string;
  checked: boolean;
  onSelect: () => void;
  disabled?: boolean;
  title: React.ReactNode;
  /** One quiet word beside the title. */
  note?: React.ReactNode;
  detail?: React.ReactNode;
  price?: React.ReactNode;
  per?: React.ReactNode;
  /** What it costs afterwards, under the price. */
  after?: React.ReactNode;
}

/** One thing to buy, picked with a click or the arrow keys. A radio button underneath. */
export function Choice({ name, checked, onSelect, disabled, title, note, detail, price, per, after }: ChoiceProps) {
  return (
    <label
      className={cn(
        'relative flex min-h-16 cursor-pointer items-center gap-3.5 rounded-xl border px-4 py-3 transition-colors duration-150',
        'has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-st-focus',
        checked ? 'border-st-fg/70 bg-st-fill-hover' : 'border-st-line bg-st-fill hover:border-st-line-strong',
        disabled && 'pointer-events-none opacity-50',
      )}
    >
      <input type="radio" name={name} checked={checked} disabled={disabled} onChange={onSelect} className="absolute inset-0 size-full cursor-pointer appearance-none opacity-0" />
      <span aria-hidden="true" className={cn('grid size-4 shrink-0 place-items-center rounded-full border transition-colors duration-150', checked ? 'border-st-fg' : 'border-st-fg-3')}>
        <span className={cn('size-2 rounded-full bg-st-fg transition-transform duration-150 ease-st-out', checked ? 'scale-100' : 'scale-0')} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-ui font-medium text-st-fg">{title}</span>
          {note && <span className="text-ui-xs text-st-fg-2">{note}</span>}
        </span>
        {detail && <span className="mt-0.5 block text-ui-sm text-st-fg-2">{detail}</span>}
      </span>
      {price && (
        <span className="shrink-0 text-right tabular-nums">
          <span className="text-ui font-semibold text-st-fg">{price}</span>
          {per && <span className="text-ui-sm text-st-fg-2">{per}</span>}
          {after && <span className="mt-0.5 block text-ui-sm text-st-fg-2">{after}</span>}
        </span>
      )}
    </label>
  );
}
