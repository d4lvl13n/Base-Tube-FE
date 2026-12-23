import React, { useEffect, useState } from 'react';
import { REPORT_REASON_MAX_LENGTH, reportFailureOf, type ReportResult } from '../../../api/report';
import { common } from '../../copy/common';
import { watch } from '../../copy/watch';
import { Button, Dialog, Field, Notice, Select, Textarea, toast } from '../../ui';

const words = watch.report;
/** Leaves room for the longest reason and ": " in what the server keeps. */
const DETAILS_MAX = REPORT_REASON_MAX_LENGTH - 100;

export interface ReportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subject: keyof typeof words.titles;
  /** Sends the reason, and the details after it when there are some. */
  onSend: (reason: string) => Promise<ReportResult>;
}

/** Tells our team about something that should not be here. */
export function ReportDialog({ open, onOpenChange, subject, onSend }: ReportDialogProps) {
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setReason(''); setDetails(''); setError(undefined); } }, [open]);

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!reason || busy) return;
    setBusy(true);
    setError(undefined);
    try {
      const { alreadyReported } = await onSend(details.trim() ? `${reason}: ${details.trim()}` : reason);
      toast.success(alreadyReported ? words.already : words.sent);
      onOpenChange(false);
    } catch (failure) {
      setError(words.failures[reportFailureOf(failure)]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} size="sm" locked={busy} title={words.titles[subject]}>
      <form onSubmit={(event) => { void send(event); }} className="space-y-4">
        <Field label={words.reason}>
          <Select value={reason} required onChange={(event) => setReason(event.target.value)}>{words.reasons.map((option) => <option key={option} value={option}>{option}</option>)}</Select>
        </Field>
        <Field label={words.details}><Textarea value={details} maxLength={DETAILS_MAX} rows={3} onChange={(event) => setDetails(event.target.value)} /></Field>
        {error && <Notice tone="danger">{error}</Notice>}
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="ghost" disabled={busy} onClick={() => onOpenChange(false)}>{common.cancel}</Button>
          <Button type="submit" variant="solid" disabled={!reason} loading={busy}>{words.send}</Button>
        </div>
      </form>
    </Dialog>
  );
}
