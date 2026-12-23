import React from 'react';
import { checkAuditSession } from '../../hooks/channelAuditSession';
import { channel as copy } from '../copy/channel';
import { Button } from '../ui';
import { channelName } from './address';
import { BackToHistory } from './BackToForm';
import { ReportSkeleton } from './ReportSkeleton';

export interface AuditRecoveryProps {
  account: string;
  channel: string;
  onStop: () => void;
}

/** The wait is over and nobody knows the result. It can only be looked up: nothing here starts another audit. */
export function AuditRecovery({ account, channel, onStop }: AuditRecoveryProps) {
  return (
    <ReportSkeleton name={channelName(channel)} back={<BackToHistory />}>
      <div role="status" className="min-w-0 flex-1 basis-80 space-y-1">
        <p className="text-ui font-medium text-st-fg">{copy.recovery.title}</p>
        <p className="text-ui-sm text-st-fg-2">{copy.recovery.unknown}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void checkAuditSession(account)}>{copy.recovery.check}</Button>
        <Button variant="ghost" onClick={onStop}>{copy.recovery.stop}</Button>
      </div>
    </ReportSkeleton>
  );
}
