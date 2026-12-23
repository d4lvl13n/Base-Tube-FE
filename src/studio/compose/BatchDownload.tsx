import React, { useState } from 'react';
import { Check, ChevronDown, Download } from 'lucide-react';
import { type StudioExportChoice, studioExportChoiceLabel, studioSuggestedExport } from '../../api/studioErrors';
import { downloadStudioBlob, studioError, thumbnailStudioApi } from '../../api/thumbnailStudio';
import { batch as text } from '../copy/compose';
import { useDownload } from '../library/useDownload';
import { Button, IconButton, Notice, Popover, Segmented } from '../ui';
import type { Batch } from './useBatch';

/** The chosen thumbnail of every video in one file, with a list of what is in it. */
export function useBatchDownload(batch: Batch) {
  const [choice, setChoice] = useState<StudioExportChoice>({ format: 'png', size: 'original' });
  const { status, failure, start } = useDownload();
  const versions = batch.projects.flatMap((project) => (project.selectedVersionId ? [project.selectedVersionId] : []));
  const run = (next: StudioExportChoice) => {
    setChoice(next);
    return start(async () => downloadStudioBlob(await thumbnailStudioApi.exportSelection(versions, next.format, next.size), text.download.fileName));
  };
  return { choice, setChoice, status, failure, run, some: versions.length > 0, ready: batch.ready && versions.length === batch.projects.length && !batch.choosing };
}
export type BatchDownloadState = ReturnType<typeof useBatchDownload>;

export function BatchDownload({ download: { choice, setChoice, status, run, ready } }: { download: BatchDownloadState }) {
  const words = text.download;
  return (
    <div className="flex">
      <Button disabled={!ready} loading={status === 'busy'} className="rounded-r-none" onClick={() => void run(choice)}>
        {status === 'done' ? <Check aria-hidden="true" /> : <Download aria-hidden="true" />}
        <span className="max-sm:sr-only">{status === 'done' ? words.done : words.button}</span>
      </Button>
      <Popover
        label={words.options}
        align="end"
        className="w-72 space-y-4"
        trigger={<IconButton label={words.options} variant="secondary" className="w-8 rounded-l-none border-l border-st-shell/40 coarse:w-11"><ChevronDown aria-hidden="true" /></IconButton>}
      >
        <Setting label={words.file}>
          <Segmented block label={words.file} value={choice.format} onChange={(format) => setChoice({ ...choice, format })} options={(['png', 'jpeg'] as const).map((value) => ({ value, label: words.files[value] }))} />
        </Setting>
        <Setting label={words.size}>
          <Segmented block label={words.size} value={choice.size} onChange={(size) => setChoice({ ...choice, size })} options={(['original', 'youtube'] as const).map((value) => ({ value, label: words.sizes[value] }))} />
        </Setting>
      </Popover>
    </div>
  );
}

const Setting = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div><p aria-hidden="true" className="mb-1.5 text-ui-sm font-medium text-st-fg">{label}</p>{children}</div>
);

/** Why the file could not be made, and the one that can. */
export function BatchDownloadFailure({ download: { failure, run } }: { download: BatchDownloadState }) {
  if (!failure) return null;
  const suggested = studioSuggestedExport(failure);
  return (
    <Notice tone="danger" className="mb-4" action={suggested && <Button size="sm" onClick={() => void run(suggested)}>{text.download.instead(studioExportChoiceLabel(suggested))}</Button>}>
      {studioError(failure).message}
    </Notice>
  );
}
