import React from 'react';
import { ChevronRight } from 'lucide-react';
import { cn, Thumb } from '../ui';
import { isShort } from './format';
import type { PlanVideo } from './readNumbers';

/** Every image of a row has the same frame; a Short stands whole inside it. */
export function RowThumb({ video, src, short = video ? isShort(video) : false, className }: { video?: Pick<PlanVideo, 'thumbnailUrl' | 'videoUrl'>; src?: string; short?: boolean; className?: string }) {
  return <Thumb src={src ?? video?.thumbnailUrl} alt="" fit={short ? 'contain' : 'cover'} className={cn('w-20 shrink-0 rounded-md sm:w-28', className)} />;
}

export const rowClass = 'flex min-h-12 w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors duration-150 hover:bg-st-fill sm:gap-4';

/** Title and its short state: side by side, or stacked on a phone. */
export function RowText({ title, trailing }: { title: React.ReactNode; trailing?: React.ReactNode }) {
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-6">
      <span className="min-w-0 flex-1 text-ui font-medium text-st-fg">{title}</span>
      {trailing && <span className="min-w-0 text-ui-sm tabular-nums text-st-fg-2 sm:max-w-[45%] sm:truncate sm:text-right">{trailing}</span>}
    </span>
  );
}

/** One line of a list that opens in place. The whole line is the button. */
export function OpenRow({ image, title, trailing, children }: { image?: React.ReactNode; title: React.ReactNode; trailing?: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="-mx-3">
      <details className="group/row">
        <summary className={cn(rowClass, 'cursor-pointer list-none [&::-webkit-details-marker]:hidden')}>
          {image}
          <RowText title={title} trailing={trailing} />
          <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-st-fg-3 transition-transform duration-200 ease-st-out group-open/row:rotate-90" />
        </summary>
        <div className={cn('px-3 pb-6 pt-2', Boolean(image) && 'sm:pl-[8.75rem]')}>{children}</div>
      </details>
    </li>
  );
}
