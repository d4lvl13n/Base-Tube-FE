import React from 'react';
import { Info } from 'lucide-react';
import { common } from '../copy/common';
import { Popover } from './Popover';

/** An explanation a person can do without: behind a button, so it also opens with a finger or a key. */
export function InfoTip({ label, children }: { label: React.ReactNode; children: React.ReactNode }) {
  const name = typeof label === 'string' ? common.about(label) : common.moreInfo;
  return (
    <Popover
      label={name}
      side="top"
      align="center"
      className="w-auto max-w-72 px-3 py-2 text-ui-xs text-st-fg-2"
      trigger={
        <button
          type="button"
          aria-label={name}
          onClick={(event) => event.stopPropagation()}
          className="relative grid size-4 shrink-0 place-items-center rounded-full text-st-fg-3 transition-colors duration-150 before:absolute before:-inset-2 before:content-[''] coarse:before:-inset-3 hover:text-st-fg"
        >
          <Info aria-hidden="true" className="size-3.5" />
        </button>
      }
    >
      {children}
    </Popover>
  );
}
