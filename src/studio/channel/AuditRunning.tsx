import React from 'react';
import { channel as copy } from '../copy/channel';
import { Spinner } from '../ui';
import { channelName } from './address';
import { BackToHistory } from './BackToForm';
import { formatTime } from '../plan/format';
import { ReportSkeleton } from './ReportSkeleton';
import { useNow } from './useNow';

/** One request that answers once: no percentage and no steps, only what is true. The page's status reads the title aloud. */
export function AuditRunning({ channel, startedAt }: { channel: string; startedAt: number }) {
  const now = useNow(1000);
  const seconds = Math.max(0, Math.floor((now - startedAt) / 1000));
  return (
    <ReportSkeleton name={channelName(channel)} back={<BackToHistory />}>
      <p aria-hidden="true" className="flex items-center gap-2 text-ui font-medium text-st-fg">
        <Spinner className="size-4" />{copy.running.title}
      </p>
      <span aria-hidden="true" className="text-ui tabular-nums text-st-fg-2">{formatTime(seconds)}</span>
      <p className="basis-full text-ui-sm text-st-fg-2">{copy.running.body}</p>
    </ReportSkeleton>
  );
}
