import React from 'react';
import { StudioCreditsScope } from '../../components/pages/CTREngine/components/studio/StudioPaidAction';
import { batch as text } from '../copy/compose';
import { ProgressBar, Segmented } from '../ui';
import { BatchPaid } from './BatchPaid';
import type { Batch } from './useBatch';

/** Always in view: how far the running work is, how fine the next one, and the one button with its total. */
export function BatchBar({ batch }: { batch: Batch }) {
  const { create, progress, projects, open, gaps } = batch;
  return (
    <section aria-label={text.createAll} className="sticky bottom-0 z-10 -mb-4 mt-3 space-y-3 bg-st-surface py-4 max-md:bottom-[calc(var(--st-tabbar)+env(safe-area-inset-bottom))]">
      <StudioCreditsScope availableCredits={batch.available}>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          {progress && <Progress {...progress} wide={open.length > 0} />}
          {open.length > 0 && (
            <div className="flex flex-1 items-center gap-3 text-ui-sm text-st-fg-2 max-sm:justify-between">
              <span aria-hidden="true">{text.quality}</span>
              <Segmented label={text.quality} value={batch.quality} disabled={batch.busy} options={(['standard', 'high'] as const).map((value) => ({ value, label: text.qualities[value] }))} onChange={batch.setQuality} />
            </div>
          )}
          {gaps > 0 && <p role="status" className="text-ui-sm text-st-warning-fg">{text.notReady(gaps)}</p>}
          <BatchPaid
            batch={batch}
            action={create.key}
            label={projects.length > 1 && open.length === projects.length ? text.createAll : text.create(create.count)}
            credits={create.credits}
            running={progress && !open.length ? text.creating(progress.making) : null}
            disabled={batch.busy || !batch.ready || gaps > 0}
            className="flex flex-wrap items-center justify-end gap-2 max-sm:w-full"
            buttonClassName="h-10 px-4 max-sm:w-full coarse:h-11"
            onRun={() => void create.run()}
          />
        </div>
      </StudioCreditsScope>
    </section>
  );
}

function Progress({ ready, total, wide }: { ready: number; total: number; wide: boolean }) {
  const label = text.progress(ready, total);
  return (
    <div className={wide ? 'w-full' : 'min-w-0 max-w-md flex-1 basis-64 max-sm:max-w-none sm:mr-auto'}>
      <p className="mb-2 flex flex-wrap justify-between gap-x-4 text-ui-sm">
        <span className="font-medium tabular-nums text-st-fg">{label}</span>
        <span className="text-st-fg-2">{text.leave}</span>
      </p>
      <ProgressBar value={(ready / total) * 100} label={label} />
    </div>
  );
}
