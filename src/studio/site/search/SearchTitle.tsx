import React from 'react';
import { site } from '../../copy/site';
import { cn } from '../../ui';
import { Suggestions } from './Suggestions';
import { useSearchBox } from './useSearchBox';

const words = site.search;
/** Past this, the words are written smaller, so that more of them are seen at once. */
const LONG = 26;

/** The words searched, as large as a title. They are the field itself: a press, and they are corrected. */
export function SearchTitle() {
  const box = useSearchBox();
  const { onValueChange, ...field } = box.field;
  return (
    <div role="search" className="relative">
      <input
        type="search"
        data-large
        enterKeyHint="search"
        aria-label={words.label}
        placeholder={words.short}
        className={cn('w-full border-b border-transparent bg-transparent pb-2 font-semibold text-st-fg outline-none transition-colors duration-150 placeholder:text-st-fg-3 hover:border-st-line-strong focus:border-st-line-strong', box.value.length > LONG ? 'text-heading sm:text-hero' : 'text-stage')}
        {...field}
        onChange={(event) => onValueChange(event.target.value)}
      />
      {box.open && <Suggestions box={box} className="absolute inset-x-0 top-full z-10 mt-2 max-h-[min(25rem,50dvh)] max-w-[40rem] overflow-y-auto overscroll-contain rounded-xl bg-st-overlay shadow-st-float" />}
    </div>
  );
}
