import React, { useRef, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { studioError } from '../../api/thumbnailStudio';
import { StudioCreditsScope } from '../../components/pages/CTREngine/components/studio/StudioPaidAction';
import { batch as text } from '../copy/compose';
import { Button, IconButton, LoadError, Page, PageHeader } from '../ui';
import { BATCH_LIMIT } from './batch';
import { BatchBar } from './BatchBar';
import { BatchDownload, BatchDownloadFailure, useBatchDownload } from './BatchDownload';
import { BatchAdd, BatchStart, useBatchProjects } from './BatchPicker';
import { BatchVideo, BatchVideoSkeleton } from './BatchVideo';
import { useBatch } from './useBatch';

/** Several videos, one total, one button. The thumbnails appear under each video as they are made. */
export function BatchView({ account }: { account: string }) {
  const batch = useBatch(account);
  const list = useBatchProjects(account);
  const download = useBatchDownload(batch);
  const [adding, setAdding] = useState(false);
  const add = useRef<HTMLButtonElement>(null);
  const { chosen, choose, rows } = batch;
  const remove = (id: string) => {
    choose(chosen.filter((value) => value !== id));
    // Its own button is gone: the focus goes to the one that adds a video.
    window.setTimeout(() => add.current?.focus({ preventScroll: true }), 0);
  };
  if (!chosen.length && !adding) return <BatchStart list={list} onStart={choose} />;
  return (
    <Page width="medium">
      <PageHeader
        title={text.title}
        actions={download.some && <BatchDownload download={download} />}
      />
      <BatchDownloadFailure download={download} />
      <StudioCreditsScope availableCredits={batch.available} noticeClassName="mb-4">
        <ul aria-label={text.chosen} className="space-y-3">
          {rows.map(({ id, project, error, reading, read }) => project ? (
            <BatchVideo key={id} batch={batch} project={project} onRemove={() => remove(id)} />
          ) : error ? (
            <li key={id} className="flex items-start gap-3">
              <LoadError className="flex-1" retrying={reading} onRetry={read}>{studioError(error).message || text.unreadable}</LoadError>
              <IconButton size="sm" label={text.remove(text.unread)} className="mt-2 text-st-fg-3" onClick={() => remove(id)}><X aria-hidden="true" /></IconButton>
            </li>
          ) : <BatchVideoSkeleton key={id} />)}
        </ul>
      </StudioCreditsScope>
      {(chosen.length < BATCH_LIMIT || adding) && (
        <Button ref={add} variant="ghost" size="lg" block disabled={batch.busy} className="mt-3 rounded-2xl bg-st-fill hover:bg-st-fill-hover" onClick={() => setAdding(true)}><Plus aria-hidden="true" />{text.add.open}</Button>
      )}
      {batch.projects.length > 0 && <BatchBar batch={batch} />}
      <BatchAdd list={list} open={adding} onOpenChange={setAdding} picked={chosen} onPick={choose} disabled={batch.busy} />
      <p className="sr-only" aria-live="polite" aria-atomic="true">{batch.operation.announcement}</p>
    </Page>
  );
}
