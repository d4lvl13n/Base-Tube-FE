import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { StudioPaidAction } from '../../components/pages/CTREngine/components/studio/StudioPaidAction';
import { isStudioTerminal, studioRetries } from '../../hooks/useStudioOperation';
import type { StudioAction, StudioOperation, StudioOperationItem } from '../../types/thumbnailStudio';
import { studioFailureText } from '../../utils/studioLabels';
import { common } from '../copy/common';
import { project as text } from '../copy/project';
import { IconButton, Notice, Working } from '../ui';
import { useWorkspace } from './useWorkspace';

type PaidProps = Omit<React.ComponentProps<typeof StudioPaidAction>, 'actionKey' | 'availableCredits' | 'unavailable' | 'state' | 'working' | 'onConfirm'> & { action: string };

/** A button that starts work, at its price. `action` names the exact request: its refusal shows here and nowhere else. */
export function Paid({ action, disabled, ...props }: PaidProps) {
  const { work, start, available, blocked } = useWorkspace();
  return (
    <StudioPaidAction
      {...props}
      actionKey={action}
      disabled={disabled || blocked}
      availableCredits={available}
      unavailable={start.message}
      state={work.operation.actions[action]}
      working={work.operation.working === action}
      onConfirm={() => void work.confirm(action)}
    />
  );
}

/** Seconds since the work started, ticking. */
export function useElapsed(startedAt?: string | null) {
  const from = startedAt ? Date.parse(startedAt) : NaN;
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!Number.isFinite(from)) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [from]);
  return Number.isFinite(from) ? Math.max(0, Math.round((now - from) / 1000)) : null;
}

const LONG_WAIT_SECONDS = 90;
const STAGES: Partial<Record<StudioOperationItem['state'], string>> = {
  queued: text.making.waiting,
  preparing: text.making.preparing,
  dispatching: text.making.creating,
  finalizing: text.making.saving,
  outcome_unknown: text.making.checking,
};

/** What is happening to one result now, since when, and what to expect when it is long. */
export function MakingStatus({ operation, item, label }: { operation: StudioOperation; item: StudioOperationItem; label?: string }) {
  const seconds = useElapsed(operation.startedAt);
  const lost = item.state === 'outcome_unknown';
  const note = lost ? text.making.lost : seconds !== null && seconds > LONG_WAIT_SECONDS ? text.making.long : null;
  return (
    <span className="flex flex-col items-center gap-1 text-center text-ui-sm">
      <span className="flex items-center gap-2 text-st-fg">
        <Working className="text-st-fg">{lost ? STAGES.outcome_unknown : label || STAGES[item.state] || text.making.creating}</Working>
        {seconds !== null && <span aria-hidden="true" className="tabular-nums text-st-fg-2">{text.making.elapsed(seconds)}</span>}
      </span>
      {note && <span className="max-w-64 text-ui-xs text-st-fg-2">{note}</span>}
    </span>
  );
}

/** The work of this kind that has not ended, the last started. */
export const runningWork = (operations: StudioOperation[], action: StudioAction) =>
  operations.filter((operation) => !isStudioTerminal(operation.state) && operation.items.some((item) => item.action === action)).pop();

/** Work of these kinds that ended without its result: why, and the way to run it again or put it away. */
export function FailedWork({ actions }: { actions: StudioAction[] }) {
  const { work } = useWorkspace();
  const retries = studioRetries(work.operation.operations, work.operation.retryLinks);
  const failures = work.operation.operations
    .filter((operation) => isStudioTerminal(operation.state))
    .flatMap((operation) => operation.items.filter((item) => item.state === 'failed' && actions.includes(item.action) && !retries.has(item.id)).map((item) => ({ operation, item })));
  if (!failures.length) return null;
  return (
    <>
      {failures.map(({ operation, item }) => (
        <Notice key={item.id} tone="danger" title={text.failed[item.action]}>
          <p>{studioFailureText(item)}</p>
          <div className="flex items-center gap-2 pt-1.5">
            <RetryButton item={item} />
            <button type="button" className="rounded-md px-2 py-1 text-ui-sm font-medium text-st-fg-2 hover:text-st-fg" onClick={() => work.dismiss(operation)}>{text.dismiss}</button>
          </div>
        </Notice>
      ))}
    </>
  );
}

export function RetryButton({ item }: { item: StudioOperationItem }) {
  const { work } = useWorkspace();
  if (!item.retryable || item.errorCode === 'GENERATION_DECLINED') return null;
  return <Paid action={work.keys.retry(item)} label={common.retry} credits={work.retryCredits(item)} secondary buttonClassName="h-8 px-2.5 text-ui-sm" onRun={() => void work.retry(item)} />;
}

export const DismissButton = ({ onClick, className }: { onClick: () => void; className?: string }) => (
  <IconButton label={text.dismiss} size="sm" className={className} onClick={onClick}><X aria-hidden="true" /></IconButton>
);
