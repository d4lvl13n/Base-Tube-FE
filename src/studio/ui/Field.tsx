import React, { useCallback, useId, useLayoutEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { InfoTip } from './InfoTip';

/** The frame of every field. */
export const fieldClass =
  'w-full rounded-lg border border-st-line-strong bg-st-fill px-3 text-ui text-st-fg outline-none ' +
  'transition-[border-color,box-shadow,background-color] duration-150 hover:border-white/25 ' +
  'focus:border-white/75 focus:ring-[3px] focus:ring-white/20 ' +
  'aria-[invalid=true]:border-st-danger/60 aria-[invalid=true]:focus:ring-st-danger/20 ' +
  'disabled:cursor-not-allowed disabled:opacity-50';

export interface FieldProps {
  label: React.ReactNode;
  /** A counter, right of the label, shown only when it matters. */
  aside?: React.ReactNode;
  /** Helpful but not needed: opens from an info button, never printed under the field. */
  info?: React.ReactNode;
  error?: React.ReactNode;
  className?: string;
  /** Hide the label from view; it is still read aloud. */
  hideLabel?: boolean;
  /** One form control. It receives the id and the descriptions. */
  children: React.ReactElement;
}

/** One label and its control. The only line under a field is its error. */
export function Field({ label, aside, info, error, className, hideLabel = false, children }: FieldProps) {
  const auto = useId();
  const id = (children.props as { id?: string }).id || auto;
  return (
    <div className={cn('min-w-0', className)}>
      <div className={cn('mb-1.5 flex min-h-5 items-center gap-1.5', hideLabel && 'sr-only')}>
        <label htmlFor={id} className="text-ui-sm font-medium text-st-fg">{label}</label>
        {info && <InfoTip label={label}>{info}</InfoTip>}
        {aside && <span className="ml-auto text-ui-xs tabular-nums text-st-fg-3">{aside}</span>}
      </div>
      {React.cloneElement(children, {
        id,
        'aria-describedby': error ? `${id}-error` : undefined,
        'aria-invalid': error ? true : (children.props as { 'aria-invalid'?: boolean })['aria-invalid'],
      } as React.HTMLAttributes<HTMLElement>)}
      {error && <p id={`${id}-error`} role="alert" className="mt-1.5 text-ui-xs text-st-danger-fg">{error}</p>}
    </div>
  );
}

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...rest },
  ref,
) {
  return <input ref={ref} className={cn(fieldClass, 'h-9 coarse:h-11', className)} {...rest} />;
});

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** The tallest it grows before it scrolls, in pixels. */
  maxHeight?: number;
  /** No frame: the container around it draws one. */
  bare?: boolean;
}

/** Grows with its text. */
export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, maxHeight = 320, bare = false, value, rows = 2, ...rest },
  forwarded,
) {
  const own = useRef<HTMLTextAreaElement | null>(null);
  const ref = useCallback((node: HTMLTextAreaElement | null) => {
    own.current = node;
    if (typeof forwarded === 'function') forwarded(node);
    else if (forwarded) forwarded.current = node;
  }, [forwarded]);
  useLayoutEffect(() => {
    const node = own.current;
    if (!node) return;
    const fit = () => {
      node.style.height = 'auto';
      const height = node.scrollHeight + (node.offsetHeight - node.clientHeight);
      // Zero while hidden: the rows decide, and it is measured again once visible.
      if (node.scrollHeight) node.style.height = `${Math.min(height, maxHeight)}px`;
      node.style.overflowY = height > maxHeight ? 'auto' : 'hidden';
    };
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    let width = node.clientWidth;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      if (node.clientWidth === width) return;
      width = node.clientWidth;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    });
    observer.observe(node);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); };
  }, [value, maxHeight]);
  return (
    <textarea
      ref={ref}
      rows={rows}
      value={value}
      className={cn(bare ? 'w-full resize-none bg-transparent text-ui text-st-fg outline-none' : cn(fieldClass, 'resize-none py-2 leading-relaxed'), className)}
      {...rest}
    />
  );
});

export interface SearchInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  clearLabel: string;
}

export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(function SearchInput(
  { label, value, onValueChange, clearLabel, className, ...rest },
  ref,
) {
  return (
    <div className={cn('relative min-w-0', className)}>
      <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-st-fg-3" />
      <input
        ref={ref}
        type="search"
        aria-label={label}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && value) { event.stopPropagation(); onValueChange(''); }
        }}
        className={cn(fieldClass, 'h-9 pl-9 pr-9 coarse:h-11')}
        {...rest}
      />
      {value && (
        <button
          type="button"
          aria-label={clearLabel}
          onClick={() => onValueChange('')}
          className="absolute right-1.5 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-md text-st-fg-3 hover:bg-st-fill-hover hover:text-st-fg"
        >
          <X aria-hidden="true" className="size-3.5" />
        </button>
      )}
    </div>
  );
});
