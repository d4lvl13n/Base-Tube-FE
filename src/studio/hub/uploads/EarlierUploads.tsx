import React from 'react';
import type { UploadQueueApi, UploadQueueViewEntry } from '../../../hooks/useUploadQueue';
import { hubUploads } from '../../copy/hubUploads';
import { Button, Notice } from '../../ui';
import { UploadRow } from './UploadRow';
import { useFilePicker } from './useFilePicker';

/** Uploads that have no draft: they were started before drafts existed, or by another page. */
export function EarlierUploads({ entries, queue }: { entries: readonly UploadQueueViewEntry[]; queue: UploadQueueApi }) {
  const picker = useFilePicker(hubUploads.file.choose, (files) => void queue.reselectFiles(files), { multiple: true });
  if (entries.length === 0) return null;
  const needsFiles = entries.some(({ status }) => status === 'reselect_required');
  return (
    <section aria-label={hubUploads.earlier.title} className="mt-10">
      <h2 className="mb-3 text-title font-semibold text-st-fg">{hubUploads.earlier.title}</h2>
      {picker.input}
      {needsFiles && <Notice tone="warning" className="mb-3" action={<Button size="sm" onClick={picker.choose}>{hubUploads.file.choose}</Button>}>{hubUploads.file.reselect}</Notice>}
      <ul className="-mx-4">
        {entries.map((entry) => <UploadRow key={entry.localId} entry={entry} title={entry.filename} queue={queue} />)}
      </ul>
    </section>
  );
}
