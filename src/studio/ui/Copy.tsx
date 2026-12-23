import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { cn } from '../../lib/utils';
import { common } from '../copy/common';
import { Field, Input } from './Field';
import { IconButton } from './IconButton';

/** Copies a text and says so on the button. `failed` when the browser refuses. */
export function useCopy(text: string, onCopied?: () => void) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = async () => {
    window.clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
      onCopied?.();
      timer.current = window.setTimeout(() => setState('idle'), 2000);
    } catch {
      setState('failed');
    }
  };
  return { state, copy };
}

export interface CopyFieldProps {
  label: string;
  value: string;
  /** Text only a machine reads: a key, an address on the chain. */
  mono?: boolean;
  hideLabel?: boolean;
  info?: React.ReactNode;
  /** The copy worked. */
  onCopied?: () => void;
  className?: string;
}

/** A text to take elsewhere: a link, a key. If the browser refuses to copy, the text is selected. */
export function CopyField({ label, value, mono = false, hideLabel, info, onCopied, className }: CopyFieldProps) {
  const { state, copy } = useCopy(value, onCopied);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => { if (state === 'failed') field.current?.select(); }, [state]);
  return (
    <div className={cn('flex items-end gap-2', className)}>
      <Field label={label} hideLabel={hideLabel} info={info} error={state === 'failed' && common.copyFailed} className="min-w-0 flex-1">
        <Input ref={field} readOnly value={value} onFocus={(event) => event.currentTarget.select()} className={cn(mono && 'font-mono text-ui-sm')} />
      </Field>
      <IconButton label={state === 'copied' ? common.copied : common.copyThis(label)} onClick={() => void copy()}>
        {state === 'copied' ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      </IconButton>
      <span role="status" className="sr-only">{state === 'copied' && common.copied}</span>
    </div>
  );
}
