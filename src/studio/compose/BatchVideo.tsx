import React, { useState } from 'react';
import { X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { studioError } from '../../api/thumbnailStudio';
import type { StudioProject } from '../../types/thumbnailStudio';
import { common } from '../copy/common';
import { batch as text } from '../copy/compose';
import { project as projectText } from '../copy/project';
import { youtubeLink } from '../create/youtube';
import { Button, ButtonLink, Field, IconButton, Input, Segmented, Skeleton, Working } from '../ui';
import { gapOf, isActive } from './batch';
import { BatchDetails } from './BatchDetails';
import { BatchFailures } from './BatchFailures';
import { BatchThumbnails } from './BatchThumbnails';
import type { Batch } from './useBatch';

/** Where the missing piece is added; the link is added right here. */
const FIX = { title: '?tab=video', channel: '' };
const SURFACE = 'rounded-2xl bg-st-raised px-4 pb-2 pt-4 sm:px-5';

/** One video of the batch: how many thumbnails and their price, or what it still needs. */
export function BatchVideo({ batch, project, onRemove }: { batch: Batch; project: StudioProject; onRemove: () => void }) {
  const making = !batch.open.includes(project);
  const gap = making ? null : gapOf(project, batch.open);
  const [linking, setLinking] = useState(false);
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
            {gap && <p className="mt-1 text-ui-sm text-st-warning-fg">{text.missing[gap](project.versions.length > 0)}</p>}
          </div>
          {gap === 'link' ? (
            <Button size="sm" aria-expanded={linking} disabled={batch.busy} onClick={() => setLinking(!linking)}>{text.fix.link}</Button>
          ) : gap ? (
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
      {gap === 'link' && linking && <LinkForm batch={batch} project={project} />}
      {other && <p role="status" className="mt-3 text-ui-sm"><Working>{projectText.running[other.action]}</Working></p>}
      <BatchThumbnails batch={batch} project={project} />
      <BatchFailures batch={batch} projectId={project.id} />
      <BatchDetails project={project} />
    </li>
  );
}

/** The missing link, added without leaving the page. Its form goes away once the video has it. */
function LinkForm({ batch, project }: { batch: Batch; project: StudioProject }) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const words = projectText.video;
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!youtubeLink(url)) { setError(words.linkIncomplete); return; }
    setError(null);
    try { await batch.link(project.id, url.trim()); }
    catch (failure) { setError(studioError(failure).message); }
  };
  return (
    <form noValidate onSubmit={(event) => void save(event)} className="mt-4 flex items-start gap-2">
      <Field hideLabel label={words.videoLink} error={error} className="flex-1">
        <Input type="url" inputMode="url" autoFocus value={url} placeholder={words.videoLinkPlaceholder} onChange={(event) => { setUrl(event.target.value); setError(null); }} />
      </Field>
      <Button type="submit" loading={batch.linking === project.id} disabled={!url.trim()}>{common.save}</Button>
    </form>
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
