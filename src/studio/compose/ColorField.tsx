import React, { useId } from 'react';
import { InfoTip } from '../ui';

/** One color of the design: a swatch that opens the color picker. */
export function ColorField({ label, info, value, onChange }: { label: string; info?: string; value: string; onChange: (value: string) => void }) {
  const id = useId();
  return (
    <div className="flex h-8 items-center gap-3 text-ui-sm coarse:h-11">
      <span className="flex min-w-0 flex-1 items-center gap-1.5">
        <label htmlFor={id} className="text-st-fg-2">{label}</label>
        {info && <InfoTip label={label}>{info}</InfoTip>}
      </span>
      <input
        id={id}
        type="color"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-6 w-11 shrink-0 cursor-pointer appearance-none rounded-md border border-st-line-strong bg-transparent p-0 coarse:h-9 coarse:w-14 [&::-moz-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-[5px] [&::-webkit-color-swatch]:border-0"
      />
    </div>
  );
}
