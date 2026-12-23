import React from 'react';
import { common } from '../../../copy/common';
import { Button } from '../../../ui';

export interface StepFooterProps {
  onBack?: () => void;
  /** Left of the buttons: what is chosen, what is running. */
  status?: React.ReactNode;
  /** What went wrong, above the button that was pressed. */
  notice?: React.ReactNode;
  /** The one filled button of the step. */
  children?: React.ReactNode;
}

/** Stays in view at the bottom of the page while the step scrolls. */
export function StepFooter({ onBack, status, notice, children }: StepFooterProps) {
  return (
    <footer className="sticky bottom-0 z-10 -mb-4 mt-8 space-y-3 bg-st-surface py-4 max-md:bottom-[calc(var(--st-tabbar)+env(safe-area-inset-bottom))]">
      {notice}
      <div className="flex min-h-9 items-center gap-3">
        {onBack && <Button variant="ghost" className="-ml-3.5" onClick={onBack}>{common.back}</Button>}
        <span role="status" className="min-w-0 flex-1 text-ui-sm tabular-nums text-st-fg-2">{status}</span>
        {children}
      </div>
    </footer>
  );
}
