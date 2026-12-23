import React from 'react';
import { StudioCreditsScope } from '../../components/pages/CTREngine/components/studio/StudioPaidAction';
import { batch as text } from '../copy/compose';
import { Button, ProgressBar } from '../ui';
import { BatchDownload, BatchDownloadFailure, useBatchDownload } from './BatchDownload';
import { BatchPaid } from './BatchPaid';
import type { Batch } from './useBatch';

/**
 * Always in view: how far the running work is, and what to do next. Nothing made yet: create, at
 * its total price. Once there are thumbnails, the page is for taking them; more is the other button.
 */
export function BatchBar({ batch }: { batch: Batch }) {
  const download = useBatchDownload(batch);
  const { create, progress, projects, open, eligible, results, picked } = batch;
  const taking = results || (!eligible.length && picked.available > 0);
  const some = eligible.length < open.length;
  // Each video says what it needs: there is nothing to press yet.
  if (!progress && !eligible.length && !taking) return null;
  return (
    <section aria-label={text.actions} className="sticky bottom-0 z-10 -mb-4 mt-3 space-y-3 bg-st-surface py-4 max-md:bottom-[calc(var(--st-tabbar)+env(safe-area-inset-bottom))]">
      <BatchDownloadFailure download={download} />
      <StudioCreditsScope availableCredits={batch.available}>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          {progress && <Progress {...progress} />}
          {eligible.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 max-sm:order-last max-sm:w-full sm:mr-auto">
              <BatchPaid
                batch={batch}
                action={create.key}
                label={taking ? text.createMore(create.count) : projects.length > 1 && eligible.length === projects.length ? text.createAll : text.create(create.count)}
                credits={create.credits}
                secondary={taking}
                disabled={batch.busy || !batch.ready}
                className="flex flex-wrap items-center gap-2 max-sm:w-full"
                buttonClassName="h-10 px-4 max-sm:w-full coarse:h-11"
                onRun={() => void create.run()}
              />
              {some && <p role="status" className="text-ui-sm text-st-fg-2">{text.some(eligible.length, open.length)}</p>}
            </div>
          )}
          {(taking || picked.ids.length > 0) && (
            <div className="ml-auto flex items-center gap-x-3 gap-y-2 max-sm:w-full max-sm:flex-wrap">
              {picked.full && !picked.every && <p role="status" className="text-ui-sm text-st-fg-2">{text.download.full}</p>}
              {!picked.ids.length && picked.available > 0 && <Button variant="ghost" className="h-10 coarse:h-11" onClick={picked.newest}>{picked.every ? text.selectAll : text.selectNewest(picked.available)}</Button>}
              <BatchDownload download={download} main={taking} />
            </div>
          )}
        </div>
      </StudioCreditsScope>
    </section>
  );
}

function Progress({ ready, total }: { ready: number; total: number }) {
  const label = text.progress(ready, total);
  return (
    <div className="w-full">
      <p className="mb-2 flex flex-wrap justify-between gap-x-4 text-ui-sm">
        <span className="font-medium tabular-nums text-st-fg">{label}</span>
        <span className="text-st-fg-2">{text.leave}</span>
      </p>
      <ProgressBar value={(ready / total) * 100} label={label} />
    </div>
  );
}
