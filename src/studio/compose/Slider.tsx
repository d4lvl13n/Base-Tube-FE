import React, { useId } from 'react';

export interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** How the value reads: "120%". */
  format?: (value: number) => string;
  onChange: (value: number) => void;
}

/** One adjustable number on one line: name, track, value. */
export function Slider({ label, value, min, max, step = 1, format = (number) => String(Math.round(number)), onChange }: SliderProps) {
  const id = useId();
  return (
    <div className="flex h-8 items-center gap-3 text-ui-sm coarse:h-11">
      <label htmlFor={id} className="w-[4.75rem] shrink-0 text-st-fg-2">{label}</label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={format(value)}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-1.5 min-w-0 flex-1 cursor-pointer accent-st-fg"
      />
      <output htmlFor={id} className="w-11 shrink-0 text-right tabular-nums text-st-fg">{format(value)}</output>
    </div>
  );
}
export const percent = (value: number) => `${Math.round(value * 100)}%`;
