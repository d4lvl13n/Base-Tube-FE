import React from 'react';

/** What scrolls in a tool, above its main button. */
export const PanelBody = ({ children }: { children: React.ReactNode }) => (
  <div className="space-y-5 px-4 pb-6 pt-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain">{children}</div>
);

/** The main button of a tool, always in reach. */
export const PanelFooter = ({ children }: { children: React.ReactNode }) => (
  <div className="sticky bottom-0 z-10 space-y-3 border-t border-st-line bg-st-surface px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 lg:static lg:shrink-0">{children}</div>
);
