import React from 'react';
import { hubUploads } from '../../copy/hubUploads';
import { Button, InfoTip, Notice, ProgressBar } from '../../ui';
import type { TechnicalState } from './draftStatus';
import type { useFileAction } from './useFileAction';

const words = hubUploads.file;

interface FileStateProps {
  title: string;
  technical: TechnicalState;
  action: ReturnType<typeof useFileAction>;
}

/** The file needs the creator: what happened, and the one thing to do. */
export function FileProblem({ technical, action }: FileStateProps) {
  if (technical.tone !== 'attention') return null;
  return (
    <Notice
      tone="warning"
      title={technical.label}
      action={action.label && (
        <>
          {technical.action === 'verify_cancel' && <Button size="sm" variant="ghost" disabled={action.busy} onClick={action.cancel}>{words.cancel}</Button>}
          <Button size="sm" loading={action.busy} onClick={action.run}>{action.label}</Button>
        </>
      )}
    >
      {(technical.detail || action.message) && (
        <>
          {technical.detail && <p>{technical.detail}</p>}
          {action.message && <p role="alert" className="text-st-fg">{action.message}</p>}
        </>
      )}
    </Notice>
  );
}

/** The file is on its way: how far it is, until it can be watched. */
export function FileProgress({ title, technical, action }: FileStateProps) {
  const { tone, label, detail, percent, key } = technical;
  const problem = tone === 'attention';
  const processing = key === 'received' || key === 'server-working';
  return (
    <div className="text-ui-sm text-st-fg-2">
      {/* A new percentage is not news: read aloud, it would never stop. A problem speaks for itself. */}
      <p role="status" className="sr-only">{problem ? '' : percent === null ? label : words.uploadingAloud}</p>
      {!problem && key !== 'playback' && (
        <>
          <div className="flex min-h-8 items-center gap-1.5">
            <p aria-hidden="true" className="tabular-nums">{label}</p>
            {processing && <InfoTip label={words.processing}>{words.processingInfo}</InfoTip>}
            {action.label && <Button size="sm" variant="ghost" loading={action.busy} onClick={action.run} className="-mr-2.5 ml-auto">{action.label}</Button>}
          </div>
          {percent !== null && <ProgressBar value={percent} label={words.uploadOf(title)} />}
          {detail && <p className="text-ui-xs">{detail}</p>}
          {action.message && <p role="alert" className="mt-1 text-ui-xs text-st-danger-fg">{action.message}</p>}
        </>
      )}
    </div>
  );
}
