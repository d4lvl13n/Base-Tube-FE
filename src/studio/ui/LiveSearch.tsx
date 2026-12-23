import React, { useEffect, useRef, useState } from 'react';
import { common } from '../copy/common';
import { SearchInput } from './Field';

/** Typing has to pause this long: browsers limit how often an address may change, and each change is a request. */
const PAUSE_MS = 250;

export interface LiveSearchProps {
  /** What is searched: its name and its placeholder. */
  label: string;
  /** The search in use, from the address. */
  value: string;
  /** Called when the typing pauses. */
  onChange: (value: string) => void;
  className?: string;
}

/** A search kept in the address: the letters show at once, the address follows when the typing pauses. */
export function LiveSearch({ label, value, onChange, className }: LiveSearchProps) {
  const [text, setText] = useState(value);
  const sent = useRef(value);
  const change = useRef(onChange);
  change.current = onChange;
  // Changed from outside: Back, or a "Show all" button.
  useEffect(() => {
    if (value !== sent.current) { sent.current = value; setText(value); }
  }, [value]);
  useEffect(() => {
    if (text === sent.current) return;
    const timer = window.setTimeout(() => { sent.current = text; change.current(text); }, PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [text]);
  return <SearchInput label={label} placeholder={label} clearLabel={common.clearSearch} value={text} onValueChange={setText} className={className} />;
}
