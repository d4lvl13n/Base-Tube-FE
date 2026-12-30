import React from 'react';
import { hubUploads } from '../../copy/hubUploads';
import { Button, cn } from '../../ui';
import { Destination } from './Destination';

const text = hubUploads.add;

/** The page without its title. */
export const WHOLE_PAGE = 'min-h-[max(20rem,calc(var(--st-page-height)-10.5rem))]';

/** Where videos come in: drop them, or choose them. `whole`: nothing else is on the page yet. */
export function DropArea({ whole, onChoose }: { whole: boolean; onChoose: () => void }) {
  return (
    <section
      aria-label={hubUploads.title}
      className={cn('flex flex-col items-center justify-center rounded-2xl bg-st-raised px-6 py-12 text-center', whole ? WHOLE_PAGE : 'min-h-[max(20rem,calc(var(--st-page-height)-14rem))]')}
    >
      {/* Nothing is dropped with a finger. */}
      <p className="mb-5 text-heading font-semibold text-st-fg coarse:hidden">{text.drop}</p>
      <Button variant="solid" onClick={onChoose}>{text.choose}</Button>
      <p className="mt-4 text-ui-sm text-st-fg-2">{text.limits}</p>
      <Destination className="mt-8" />
    </section>
  );
}

/** Files are held over the window: wherever they are dropped, they are added. */
export function DropHint({ children = text.release }: { children?: React.ReactNode }) {
  return (
    <div className="pointer-events-none fixed bottom-[var(--st-page-bottom)] left-[var(--st-menu)] right-[var(--st-page-side)] top-[var(--st-page-top)] z-st-nav grid place-items-center bg-st-surface/90 max-md:left-0 md:rounded-xl">
      <p className="text-heading font-semibold text-st-fg">{children}</p>
    </div>
  );
}
