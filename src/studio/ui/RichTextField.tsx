import React, { lazy, Suspense, useId } from 'react';
import { cn } from '../../lib/utils';
import { InfoTip } from './InfoTip';
import type { RichTextEditorProps } from './RichTextEditor';

// The editor library is heavy: only a page that shows the field loads it.
const RichTextEditor = lazy(() => import('./RichTextEditor'));

export interface RichTextFieldProps extends Pick<RichTextEditorProps, 'value' | 'onChange' | 'placeholder' | 'disabled'> {
  label: string;
  /** A counter, right of the label, shown only when it matters. */
  aside?: React.ReactNode;
  /** A small button right of the label, like "Write with AI". */
  action?: React.ReactNode;
  info?: React.ReactNode;
  error?: React.ReactNode;
  className?: string;
}

/** One label and a text with formatting. `value` is HTML; text saved earlier comes back unchanged. */
export function RichTextField({ label, aside, action, info, error, className, ...editor }: RichTextFieldProps) {
  const id = useId();
  return (
    <div className={cn('min-w-0', className)}>
      <div className={cn('mb-1.5 flex items-center gap-1.5', action ? 'min-h-8' : 'min-h-5')}>
        <span id={`${id}-label`} className="text-ui-sm font-medium text-st-fg">{label}</span>
        {info && <InfoTip label={label}>{info}</InfoTip>}
        <span className="ml-auto flex items-center gap-3 text-ui-xs tabular-nums text-st-fg-3">{aside}{action}</span>
      </div>
      <div
        className={cn(
          'overflow-hidden rounded-lg border border-st-line-strong bg-st-fill transition-[border-color,box-shadow] duration-150 hover:border-white/25',
          'focus-within:border-white/75 focus-within:ring-[3px] focus-within:ring-white/20',
          error && 'border-st-danger/60 focus-within:ring-st-danger/20',
          editor.disabled && 'opacity-50',
        )}
      >
        {/* The height of the empty field, so nothing below moves when the editor arrives. */}
        <Suspense fallback={<div aria-hidden="true" className="h-[11.5625rem] coarse:h-[12.0625rem]" />}>
          <RichTextEditor {...editor} label={label} labelledBy={`${id}-label`} describedBy={error ? `${id}-error` : undefined} />
        </Suspense>
      </div>
      {error && <p id={`${id}-error`} role="alert" className="mt-1.5 text-ui-xs text-st-danger-fg">{error}</p>}
    </div>
  );
}
