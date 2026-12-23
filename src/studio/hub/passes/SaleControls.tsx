import React, { useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { businessErrorBody } from '../../../api/creatorBusiness';
import { useSaleAction } from '../../../hooks/useCreatorBusiness';
import { plainApiError } from '../../../utils/plainApiError';
import { hubPasses } from '../../copy/hubPasses';
import { Button, ConfirmDialog, Dialog, toast } from '../../ui';
import { screenWords } from '../business/businessFormat';
import { PAUSE_CONFIRM_LINES, resumeRefusalLines, saleControl, type SaleControl, type SaleSubject } from '../business/passActions';

const words = hubPasses.sale;

interface Refusal { title: string; lines: string[] }

/** Why sales could not resume: what to fix first, or what went wrong. */
function refusalOf(error: unknown): Refusal {
  const body = businessErrorBody(error);
  if (body?.code === 'SALE_CANNOT_RESUME') return { title: words.stillPaused, lines: resumeRefusalLines(body).map(screenWords) };
  return { title: words.resumeFailed, lines: [plainApiError(error, words.tryAgain).message] };
}

const Lines = ({ lines }: { lines: readonly string[] }) => (
  <ul className="list-disc space-y-2 pl-4 text-ui-sm text-st-fg-2 marker:text-st-fg-3">
    {lines.map((line) => <li key={line}>{line}</li>)}
  </ul>
);

/**
 * Pause and resume the sales of one pass. Pausing asks first and says what happens; resuming runs
 * at once, and says what to fix when the server refuses. Render `dialog` next to the control.
 */
export function useSaleActionFlow(pass: SaleSubject | null | undefined) {
  const { mutateAsync, isPending } = useSaleAction();
  const [asking, setAsking] = useState(false);
  const [refusal, setRefusal] = useState<Refusal>();
  const [refused, setRefused] = useState(false);
  const control: SaleControl = pass ? saleControl(pass) : { kind: 'none' };

  const pause = async () => {
    if (!pass) return;
    await mutateAsync({ passId: pass.passId, action: 'pause' });
    toast.success(words.paused);
  };

  const resume = async () => {
    if (!pass || isPending) return;
    try {
      const { pass: now, message } = await mutateAsync({ passId: pass.passId, action: 'resume' });
      // Resumed, and still blocked by something else: the server says what.
      if (now.purchaseBlock.canPurchase) toast.success(words.resumed);
      else toast.warning(screenWords(message));
    } catch (error) {
      setRefusal(refusalOf(error));
      setRefused(true);
    }
  };

  const dialog = pass && (
    <>
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title={words.pauseTitle(pass.title)}
        action={words.pause}
        onConfirm={pause}
        failed={(error) => plainApiError(error, words.pauseFailed).message}
      >
        <Lines lines={PAUSE_CONFIRM_LINES} />
      </ConfirmDialog>
      <Dialog open={refused} onOpenChange={setRefused} size="sm" title={refusal?.title}>
        {refusal && <Lines lines={refusal.lines} />}
      </Dialog>
    </>
  );

  return { control, pending: isPending, requestPause: () => setAsking(true), resume: () => void resume(), dialog };
}

/** The one control of a pass's sales. Nothing for a pass that is not published, or that BaseTube paused. */
export function SaleControlButton({ pass }: { pass: SaleSubject | null | undefined }) {
  const { control, pending, requestPause, resume, dialog } = useSaleActionFlow(pass);
  const paused = control.kind === 'resume';
  if (!paused && control.kind !== 'pause') return null;
  return (
    <>
      {/* One button in both states: the focus stays on it when the sales pause. */}
      <Button variant={paused ? 'solid' : 'secondary'} loading={pending && paused} onClick={paused ? resume : requestPause}>
        {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
        {paused ? words.resume : words.pause}
      </Button>
      {dialog}
    </>
  );
}

/** "Resume sales" where a pass is said to be paused: a list, a notice. */
export function ResumeSaleButton({ pass, label }: { pass: SaleSubject; label: string }) {
  const { pending, resume, dialog } = useSaleActionFlow(pass);
  return (
    <>
      <Button size="sm" loading={pending} onClick={resume}>{label}</Button>
      {dialog}
    </>
  );
}
