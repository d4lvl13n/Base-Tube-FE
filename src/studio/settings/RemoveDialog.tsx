import React, { useState } from 'react';
import { common } from '../copy/common';
import { Button, Dialog } from '../ui';

export interface RemoveDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** What stays as it is. */
  body: string;
  action: string;
  /** Closes the dialog when it ends, whatever the outcome: a failure is told by the page. */
  onConfirm: () => Promise<void>;
}

/** Asked before something is removed that the interface cannot bring back. */
export function RemoveDialog({ open, onOpenChange, title, body, action, onConfirm }: RemoveDialogProps) {
  const [busy, setBusy] = useState(false);
  const confirm = async () => {
    setBusy(true);
    try { await onConfirm(); } finally { setBusy(false); onOpenChange(false); }
  };
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      locked={busy}
      title={title}
      description={body}
      footer={
        <>
          <Button disabled={busy} onClick={() => onOpenChange(false)}>{common.cancel}</Button>
          <Button variant="danger" loading={busy} onClick={() => { void confirm(); }}>{action}</Button>
        </>
      }
    />
  );
}
