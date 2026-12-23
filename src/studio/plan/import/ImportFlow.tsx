import React, { useEffect, useRef } from 'react';
import type { AnalyticsImportResult } from '../../../types/ctr';
import { common } from '../../copy/common';
import { plan as copy } from '../../copy/plan';
import { Button, Dialog, Notice } from '../../ui';
import { ColumnsStep } from './ColumnsStep';
import { DatesStep } from './DatesStep';
import { describeCoverage } from './fields';
import { FileStep } from './FileStep';
import { ReviewStep } from './ReviewStep';
import { useAnalyticsImport, type AnalyticsImport, type ImportStep } from './useAnalyticsImport';

const words = copy.import;

/** The import, one step at a time in the same dialog. */
export function ImportFlow({ open, onClose, onImported }: { open: boolean; onClose: () => void; onImported: (result: AnalyticsImportResult) => void }) {
  const flow = useAnalyticsImport();
  const { step, unavailable } = flow;
  const body = useStepFocus(step);
  const title = step === 'file' ? words.title : words.steps[step];
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => { if (!next) onClose(); }}
      title={title}
      initialFocus={body}
      // Choosing the file is the step: it needs no button.
      footer={unavailable || step === 'file' ? undefined : <Actions flow={flow} onDone={(result) => { onImported(result); onClose(); }} />}
    >
      <div ref={body} tabIndex={-1} role="group" aria-label={title} className="outline-none">
        {unavailable ? <Notice role="status">{words.unavailable}</Notice> : <Step flow={flow} />}
      </div>
    </Dialog>
  );
}

function Step({ flow }: { flow: AnalyticsImport }) {
  switch (flow.step) {
    case 'file': return <FileStep flow={flow} />;
    case 'mapping': return <ColumnsStep flow={flow} />;
    case 'coverage': return <DatesStep flow={flow} />;
    case 'review': return <ReviewStep flow={flow} />;
    default: return flow.result && <p className="text-ui text-st-fg">{words.done.text(flow.result.matchedRows ?? 0, describeCoverage(flow.result.coverage))}</p>;
  }
}

/** One button moves on; Back corrects the step before. */
function Actions({ flow, onDone }: { flow: AnalyticsImport; onDone: (result: AnalyticsImportResult) => void }) {
  const { step, go, busy, result } = flow;
  if (step === 'done') return <Button variant="primary" onClick={() => result && onDone(result)}>{words.done.run}</Button>;
  const back: ImportStep = step === 'review' ? 'coverage' : step === 'coverage' && flow.analysis?.needsMapping ? 'mapping' : 'file';
  const matched = result?.matchedRows ?? 0;
  return (
    <>
      <Button variant="ghost" className="sm:mr-auto" disabled={busy} onClick={() => go(back)}>{common.back}</Button>
      {step === 'mapping' && <Button variant="solid" disabled={!flow.columns.usable} onClick={() => go('coverage')}>{words.mapping.confirm}</Button>}
      {step === 'coverage' && <Button variant="solid" disabled={!flow.dates.ready} loading={busy} onClick={flow.check}>{words.coverage.confirm}</Button>}
      {step === 'review' && (matched > 0
        ? <Button variant="solid" loading={busy} onClick={flow.save}>{words.review.confirm(matched)}</Button>
        : <Button variant="solid" onClick={() => go('file')}>{words.review.otherFile}</Button>)}
    </>
  );
}

/** A new step is read and reached from its beginning, not from the button that opened it. */
function useStepFocus(step: ImportStep) {
  const body = useRef<HTMLDivElement>(null);
  const shown = useRef(step);
  useEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    body.current?.focus();
  }, [step]);
  return body;
}
