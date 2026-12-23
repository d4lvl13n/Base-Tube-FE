import React, { useId } from 'react';
import * as Primitive from '@radix-ui/react-switch';
import { Check, Minus } from 'lucide-react';
import { cn } from '../../lib/utils';
import { InfoTip } from './InfoTip';

interface ToggleProps {
  label: React.ReactNode;
  /** Helpful but not needed: opens from an info button. */
  info?: React.ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}

/** A setting that applies at once. */
export function Switch({ label, info, checked, onChange, disabled, className }: ToggleProps) {
  const id = useId();
  return (
    <div className={cn('flex items-center justify-between gap-6', className)}>
      <div className="flex min-w-0 items-center gap-1.5">
        <label htmlFor={id} className="text-ui-sm font-medium text-st-fg">{label}</label>
        {info && <InfoTip label={label}>{info}</InfoTip>}
      </div>
      <Primitive.Root
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onChange}
        className="relative h-5 w-9 shrink-0 rounded-full bg-st-fill-active transition-colors duration-150 data-[state=checked]:bg-st-fg disabled:opacity-45 coarse:before:absolute coarse:before:-inset-3 coarse:before:content-['']"
      >
        <Primitive.Thumb className="block size-4 translate-x-0.5 rounded-full bg-st-fg shadow-sm transition-transform duration-200 ease-st-out data-[state=checked]:translate-x-[1.125rem] data-[state=checked]:bg-st-shell" />
      </Primitive.Root>
    </div>
  );
}

export interface CheckboxProps extends ToggleProps {
  /** It stands for several items, and only some are ticked. */
  mixed?: boolean;
}

/** A choice that is sent with the rest of a form, or one item of a selection. */
export function Checkbox({ label, info, checked, mixed = false, onChange, disabled, className }: CheckboxProps) {
  const box = (
    <label className={cn("relative flex min-w-0 cursor-pointer items-start gap-2.5 text-ui-sm text-st-fg coarse:before:absolute coarse:before:-inset-y-2 coarse:before:inset-x-0 coarse:before:content-['']", disabled && 'cursor-not-allowed opacity-45', !info && className)}>
      <span className="relative mt-0.5 grid size-4 shrink-0 place-items-center">
        <input
          ref={(node) => { if (node) node.indeterminate = mixed && !checked; }}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
          className="peer size-4 cursor-[inherit] appearance-none rounded border border-st-line-strong bg-st-fill transition-colors duration-150 checked:border-st-fg checked:bg-st-fg indeterminate:border-st-fg indeterminate:bg-st-fg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-st-focus"
        />
        <Check aria-hidden="true" strokeWidth={3.5} className="pointer-events-none absolute size-3 text-st-shell opacity-0 peer-checked:opacity-100" />
        <Minus aria-hidden="true" strokeWidth={3.5} className="pointer-events-none absolute size-3 text-st-shell opacity-0 peer-indeterminate:opacity-100" />
      </span>
      <span className="min-w-0">{label}</span>
    </label>
  );
  return info ? <div className={cn('flex items-center gap-1.5', className)}>{box}<InfoTip label={label}>{info}</InfoTip></div> : box;
}
