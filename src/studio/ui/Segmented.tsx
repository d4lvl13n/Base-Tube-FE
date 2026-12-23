import React, { useId } from 'react';
import { cn } from '../../lib/utils';
import { Tooltip } from './Tooltip';
import { useIndicator } from './useIndicator';

export interface SegmentedOption<T extends string> {
  value: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
  disabled?: boolean;
  /** Needed when there is only an icon: it is also shown as a tooltip. */
  'aria-label'?: string;
  /** The key that chooses it, in its tooltip. */
  keys?: string;
}

export interface SegmentedProps<T extends string> {
  /** What is being chosen, read aloud. */
  label: string;
  value: T;
  options: ReadonlyArray<SegmentedOption<T>>;
  onChange: (value: T) => void;
  size?: 'sm' | 'md';
  block?: boolean;
  disabled?: boolean;
  className?: string;
}

/** A choice between two to five short options, all visible. A group of radio buttons underneath. */
export function Segmented<T extends string>({ label, value, options, onChange, size = 'md', block = false, disabled = false, className }: SegmentedProps<T>) {
  const name = useId();
  const { list, style } = useIndicator<HTMLDivElement>(value);
  return (
    <div
      ref={list}
      role="radiogroup"
      aria-label={label}
      className={cn('relative inline-flex rounded-lg bg-st-fill p-[3px]', block && 'flex w-full', disabled && 'opacity-50', className)}
    >
      <span aria-hidden="true" style={style} className="absolute left-0 top-0 rounded-md bg-st-fill-active shadow-st-raised" />
      {options.map((option) => {
        const item = (
        <label
          key={option.value}
          data-active={option.value === value}
          className={cn(
            'relative flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-2.5 font-medium text-st-fg-2 transition-colors duration-150',
            'hover:text-st-fg data-[active=true]:text-st-fg has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-st-focus',
            size === 'sm' ? 'h-[1.625rem] text-ui-xs coarse:h-10' : 'h-[1.875rem] text-ui-sm coarse:h-10',
            block ? 'min-w-0 flex-1' : 'coarse:min-w-10',
            (disabled || option.disabled) && 'pointer-events-none opacity-50',
          )}
        >
          <input
            type="radio"
            name={name}
            className="absolute inset-0 size-full cursor-pointer appearance-none opacity-0"
            aria-label={option['aria-label']}
            checked={option.value === value}
            disabled={disabled || option.disabled}
            onChange={() => onChange(option.value)}
          />
          {option.icon && <span aria-hidden="true" className="[&_svg]:size-3.5">{option.icon}</span>}
          {option.label && <span className="truncate">{option.label}</span>}
        </label>
        );
        return option.icon && !option.label ? <Tooltip key={option.value} label={option['aria-label']} keys={option.keys}>{item}</Tooltip> : item;
      })}
    </div>
  );
}
