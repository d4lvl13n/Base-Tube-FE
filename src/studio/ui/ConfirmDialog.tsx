import React, { useEffect, useState } from 'react';
import { common } from '../copy/common';
import { Button } from './Button';
import { Dialog } from './Dialog';
import { Notice } from './feedback';
import { Field, Input } from './Field';
import { Checkbox } from './Switch';

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The question: "Delete 3 videos?" */
  title: string;
  /** What the person must know before deciding. */
  description?: React.ReactNode;
  children?: React.ReactNode;
  /** The exact action, on its button: "Delete 3 videos". */
  action: string;
  /** `danger` when it removes or stops something. */
  tone?: 'danger' | 'solid';
  /** A sentence to tick first, for what cannot be undone. */
  acknowledge?: string;
  /** A word to type first, for the gravest. */
  type?: { label: string; word: string };
  /** Resolves: the dialog closes. Rejects: it stays open and says `failed`. */
  onConfirm: () => Promise<unknown> | void;
  failed: string | ((error: unknown) => string);
}

/** Asked before something that cannot simply be done again. */
export function ConfirmDialog({ open, onOpenChange, title, description, children, action, tone = 'danger', acknowledge, type, onConfirm, failed }: ConfirmDialogProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [ticked, setTicked] = useState(false);
  const [typed, setTyped] = useState('');
  useEffect(() => { if (open) { setError(undefined); setTicked(false); setTyped(''); } }, [open]);

  const ready = (!acknowledge || ticked) && (!type || typed.trim() === type.word);
  const confirm = async () => {
    if (!ready || busy) return;
    setBusy(true);
    setError(undefined);
    try {
      await onConfirm();
      onOpenChange(false);
    } catch (reason) {
      setError(typeof failed === 'function' ? failed(reason) : failed);
    } finally {
      setBusy(false);
    }
  };

  const body = Boolean(children || acknowledge || type || error);
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      locked={busy}
      title={title}
      description={description}
      footer={
        <>
          <Button disabled={busy} onClick={() => onOpenChange(false)}>{common.cancel}</Button>
          <Button variant={tone} loading={busy} disabled={!ready} onClick={() => void confirm()}>{action}</Button>
        </>
      }
    >
      {body && (
        <div className="space-y-4">
          {children}
          {acknowledge && <Checkbox label={acknowledge} checked={ticked} onChange={setTicked} disabled={busy} />}
          {type && (
            <Field label={type.label}>
              <Input value={typed} autoComplete="off" spellCheck={false} disabled={busy} onChange={(event) => setTyped(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') void confirm(); }} />
            </Field>
          )}
          {error && <Notice tone="danger">{error}</Notice>}
        </div>
      )}
    </Dialog>
  );
}
