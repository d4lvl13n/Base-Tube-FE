import React from 'react';
import { X } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { StudioProject } from '../../types/thumbnailStudio';
import { common } from '../copy/common';
import { batch as text } from '../copy/compose';
import { project as projectText } from '../copy/project';
import { ButtonLink, IconButton, Notice, Segmented, Skeleton, Working } from '../ui';
import { gapOf, isActive } from './batch';
import { BatchDetails } from './BatchDetails';
import { BatchFailures } from './BatchFailures';
import { BatchThumbnails } from './BatchThumbnails';
import type { Batch } from './useBatch';

/** Where the missing piece is added. */
const FIX = { title: '?tab=video', link: '?tab=video&source=youtube', channel: '' };
const SURFACE = 'rounded-2xl bg-st-raised px-4 pb-2 pt-4 sm:px-5';

/** One video of the batch: how many thumbnails and their price, or what it still needs. */
export function BatchVideo({ batch, project, onRemove }: { batch: Batch; project: StudioProject; onRemove: () => void }) {
  const making = !batch.open.includes(project);
  const gap = making ? null : gapOf(project, batch.open);
  const count = batch.counts.of(project);
  const price = batch.priceOf(project);
  const address = `/ai-thumbnails/projects/${project.id}`;
  const other = batch.operation.operations.flatMap((operation) => operation.items).find((item) => item.projectId === project.id && isActive(item) && !['generate', 'edit', 'overlay'].includes(item.action));
  // The start of a piece of work brings its first video into view, by this id.
  const started = batch.operation.operations.filter((operation) => operation.items[0]?.projectId === project.id).sort((a, b) => Date.parse(b.startedAt || '') - Date.parse(a.startedAt || ''))[0];
  return (
    <li id={started && `studio-operation-${started.id}`} className={SURFACE}>
      <div className="flex items-start gap-3">
        <div className="flex min-h-8 min-w-0 flex-1 flex-wrap items-center gap-x-5 gap-y-3">
          <div className="min-w-0 flex-1 basis-56">
            <h2 tabIndex={-1} data-studio-focus className="line-clamp-2 break-words text-title font-semibold text-st-fg outline-none"><Link to={address} className="hover:underline hover:underline-offset-4 coarse:-my-2 coarse:inline-block coarse:py-2">{project.name}</Link></h2>
            {gap && <p className="mt-1 text-ui-sm text-st-warning-fg">{text.missing[gap]}</p>}
          </div>
          {gap ? (
            <ButtonLink size="sm" to={`${address}${FIX[gap]}`}>{text.fix[gap]}</ButtonLink>
          ) : !making && (
            <div className="flex items-center gap-2.5 text-ui-sm text-st-fg-2 max-sm:-mr-9 max-sm:w-[calc(100%+2.25rem)]">
              <Segmented size="sm" label={text.number(project.name)} value={String(count)} disabled={batch.busy} options={['1', '2'].map((value) => ({ value, label: value }))} onChange={(value) => batch.counts.set(project.id, Number(value))} />
              <span className="min-w-[4.75rem]">{text.numberUnit(count)}</span>
              {price !== null && <span className="ml-auto min-w-[4.25rem] text-right font-medium tabular-nums text-st-fg">{common.credits(price)}</span>}
            </div>
          )}
        </div>
        <IconButton size="sm" label={text.remove(project.name)} disabled={batch.busy} className="-mr-1.5 text-st-fg-3 coarse:-mt-1.5" onClick={onRemove}><X aria-hidden="true" /></IconButton>
      </div>
      {other && <p role="status" className="mt-3 text-ui-sm"><Working>{projectText.running[other.action]}</Working></p>}
      <BatchThumbnails batch={batch} project={project} />
      {batch.refused?.projectId === project.id && <Notice tone="danger" className="mt-4">{batch.refused.message}</Notice>}
      <BatchFailures batch={batch} projectId={project.id} />
      <BatchDetails project={project} />
    </li>
  );
}

/** A chosen video being read, in the shape it will have. */
export const BatchVideoSkeleton = () => (
  <li role="status" className={`${SURFACE} pb-5`}>
    <span className="sr-only">{common.loading}</span>
    <div className="flex items-center justify-between gap-6"><Skeleton className="h-5 w-2/5" /><Skeleton className="h-7 w-40" /></div>
    <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">{[0, 1, 2, 3].map((index) => <Skeleton key={index} className={index > 1 ? 'aspect-video rounded-lg max-sm:hidden' : 'aspect-video rounded-lg'} />)}</div>
  </li>
);
