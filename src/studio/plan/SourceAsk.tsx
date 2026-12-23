import React from 'react';
import { InfoTip } from '../ui';
import { plan as copy } from '../copy/plan';

/** What is missing from the audit, and the buttons that add it. */
export function SourceAsk({ text, info, error, className, children }: { text: string; info: string; error: string | null; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <div className="flex flex-col gap-4 rounded-xl bg-st-fill p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
        <p className="min-w-0 text-ui font-medium text-st-fg">
          {text} <span className="ml-1 inline-block align-[-0.15em]"><InfoTip label={copy.source.about}>{info}</InfoTip></span>
        </p>
        <div className="grid auto-cols-fr gap-2 sm:grid-flow-col">{children}</div>
      </div>
      {error && <p role="alert" className="mt-2 text-ui-sm text-st-danger-fg">{error}</p>}
    </div>
  );
}
