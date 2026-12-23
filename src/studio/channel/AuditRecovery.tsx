import React from 'react';
import { AUDIT_RECOVERY_WINDOW_MS, checkAuditSession } from '../../hooks/channelAuditSession';
import { channel as copy } from '../copy/channel';
import { Button, Spinner } from '../ui';
import { channelName } from './address';
import { BackToHistory } from './BackToForm';
import { ReportSkeleton } from './ReportSkeleton';
import { useNow } from './useNow';

export interface AuditRecoveryProps {
  account: string;
  channel: string;
  startedAt: number;
  onStop: () => void;
}

/** After a reload the answer can only be looked up. Nothing here starts another audit. */
export function AuditRecovery({ account, channel, startedAt, onStop }: AuditRecoveryProps) {
  const now = useNow(15_000);
  const unknown = now - startedAt >= AUDIT_RECOVERY_WINDOW_MS;
  return (
    <ReportSkeleton name={channelName(channel)} back={<BackToHistory />}>
      <div role="status" className="min-w-0 flex-1 basis-80 space-y-1">
        <p className="flex items-center gap-2 text-ui font-medium text-st-fg">{!unknown && <Spinner className="size-4" />}{copy.recovery.title}</p>
        <p className="text-ui-sm text-st-fg-2">{unknown ? copy.recovery.unknown : copy.recovery.body}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void checkAuditSession(account)}>{copy.recovery.check}</Button>
        {unknown && <Button variant="ghost" onClick={onStop}>{copy.recovery.stop}</Button>}
      </div>
    </ReportSkeleton>
  );
}
