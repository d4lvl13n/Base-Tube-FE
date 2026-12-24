import React, { useId, useRef, useState } from 'react';
import { common } from '../../../copy/common';
import { Button, Notice, Textarea } from '../../../ui';

export interface ComposerProps {
  /** What is written here: the name of the field, and its placeholder. */
  label: string;
  action: string;
  initial?: string;
  /** Rejects with the sentence to show. */
  onSend: (content: string) => Promise<void>;
  /** Missing where the field is always there: cancelling then only empties it. */
  onCancel?: () => void;
  autoFocus?: boolean;
}

/** One line to write in; its buttons come with the first press. */
export function Composer({ label, action, initial = '', onSend, onCancel, autoFocus = false }: ComposerProps) {
  const [text, setText] = useState(initial);
  const [open, setOpen] = useState(autoFocus);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const field = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  const content = text.trim();

  const cancel = () => {
    setText(initial);
    setError(undefined);
    setOpen(false);
    field.current?.blur();
    onCancel?.();
  };
  const send = async () => {
    if (!content || busy) return;
    if (content === initial.trim()) return cancel();
    setBusy(true);
    setError(undefined);
    try {
      await onSend(content);
      setText('');
      setOpen(false);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="min-w-0 flex-1" onSubmit={(event) => { event.preventDefault(); void send(); }}>
      <label htmlFor={id} className="sr-only">{label}</label>
      <Textarea
        ref={field}
        id={id}
        rows={1}
        // The server refuses a longer comment.
        maxLength={1000}
        value={text}
        placeholder={label}
        disabled={busy}
        // design-check: allow the person just asked to write here
        // eslint-disable-next-line jsx-a11y/no-autofocus
        autoFocus={autoFocus}
        onFocus={() => setOpen(true)}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) { event.preventDefault(); void send(); }
          if (event.key === 'Escape') { event.stopPropagation(); cancel(); }
        }}
      />
      {error && <Notice tone="danger" className="mt-2">{error}</Notice>}
      {(open || text !== initial) && (
        <div className="mt-2 flex justify-end gap-2">
          <Button size="sm" variant="ghost" disabled={busy} onClick={cancel}>{common.cancel}</Button>
          <Button size="sm" type="submit" disabled={!content} loading={busy}>{action}</Button>
        </div>
      )}
    </form>
  );
}
