import React from 'react';
import { Pause, Play } from 'lucide-react';
import type { UploadQueueApi } from '../../../hooks/useUploadQueue';
import { hubUploads } from '../../copy/hubUploads';
import { IconButton, InfoTip } from '../../ui';

const text = hubUploads.progress;

/** Whether this tab can be closed, and the way to hold the uploads that have not started. */
export function UploadProgress({ uploading, saved, queue }: { /** Videos this device still sends. */ uploading: number; /** Everything added here reached the server. */ saved: boolean; queue: UploadQueueApi }) {
  const canPause = queue.paused || queue.entries.some(({ status }) => ['queued', 'reserving', 'uploading', 'retry_wait'].includes(status));
  if (!uploading && !canPause && !saved) return null;
  return (
    <div className="mb-3 flex min-h-8 items-center gap-2 text-ui-sm text-st-fg-2">
      <p role="status">{queue.paused ? text.paused(uploading) : uploading ? text.uploading(uploading) : text.done}</p>
      {uploading > 0 && !queue.paused && <InfoTip label={hubUploads.queue.title}>{text.uploadingInfo}</InfoTip>}
      {canPause && (
        <IconButton size="sm" label={queue.paused ? text.resume : text.pause} onClick={() => queue.setPaused(!queue.paused)} className="ml-auto">
          {queue.paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
        </IconButton>
      )}
    </div>
  );
}
