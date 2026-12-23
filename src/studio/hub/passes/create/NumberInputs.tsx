import React, { useEffect, useState } from 'react';
import { cn, Input } from '../../../ui';

interface NumberInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type' | 'inputMode'> {
  value: number | undefined;
  /** `undefined` when the field is empty. */
  onValue: (value: number | undefined) => void;
}

const known = (value: number | undefined | null): value is number => typeof value === 'number' && Number.isFinite(value);

/** A whole number. It takes the id and the descriptions of its `Field`. */
export function CountInput({ value, onValue, className, ...rest }: NumberInputProps) {
  return (
    <Input
      type="text"
      inputMode="numeric"
      autoComplete="off"
      {...rest}
      value={known(value) ? String(value) : ''}
      onChange={(event) => {
        const digits = event.target.value.replace(/\D/g, '').slice(0, 7);
        onValue(digits ? Number(digits) : undefined);
      }}
      className={cn('tabular-nums', className)}
    />
  );
}

const amountOf = (cents: number | undefined) => (known(cents) ? String(cents / 100) : '');
const centsOf = (text: string) => (text === '' || text === '.' ? undefined : Math.round(Number(text) * 100));

/** An amount in the main unit ("12.50" or "12,50"), kept in minor units. */
export function MoneyInput({ value, onValue, className, ...rest }: NumberInputProps) {
  const [text, setText] = useState(() => amountOf(value));
  // "12." and "12.50" are the same number: what is typed stays, unless the amount was changed elsewhere.
  useEffect(() => {
    setText((typed) => (centsOf(typed) === (known(value) ? value : undefined) ? typed : amountOf(value)));
  }, [value]);
  return (
    <Input
      type="text"
      inputMode="decimal"
      autoComplete="off"
      {...rest}
      value={text}
      onChange={(event) => {
        const next = event.target.value.replace(',', '.');
        if (!/^\d*\.?\d{0,2}$/.test(next)) return;
        setText(next);
        onValue(centsOf(next));
      }}
      className={cn('tabular-nums', className)}
    />
  );
}
