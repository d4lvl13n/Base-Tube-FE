import React, { useId } from 'react';
import { RefreshCw } from 'lucide-react';
import { channel as copy } from '../copy/channel';
import { Button, Spinner, Tooltip } from '../ui';

/** The same channel again, as a new report. Nothing when its channel is not known for sure. */
export function FreshAudit({ onRun, running = false }: { onRun?: () => void; running?: boolean }) {
  const id = useId();
  if (!onRun) return null;
  return (
    <>
      <Tooltip label={copy.report.freshInfo}>
        <Button aria-describedby={id} aria-busy={running || undefined} disabled={running} onClick={onRun}>
          {running ? <Spinner /> : <RefreshCw aria-hidden="true" />}
          {running ? copy.report.refreshing : copy.report.fresh}
        </Button>
      </Tooltip>
      <span id={id} hidden>{copy.report.freshInfo}</span>
    </>
  );
}
