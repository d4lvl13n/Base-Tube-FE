import React, { useCallback, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { common } from '../../copy/common';
import { hubPassSpace } from '../../copy/hubPassSpace';
import { Button, Field, Notice, Textarea } from '../../ui';

/** The counter shows for the last characters only. */
const nearly = (length: number, max: number) => (length >= max * 0.9 ? hubPassSpace.typed(length, max) : undefined);

/**
 * A text that turns into its field where it is read. The focus comes back to the button that opened
 * it, or to the one that took its place: "Add" becomes "Edit" once there is a text.
 */
export function useInPlace() {
  const [editing, setEditing] = useState(false);
  const button = useRef<HTMLButtonElement | null>(null);
  const waiting = useRef(false);
  const opener = useCallback((node: HTMLButtonElement | null) => {
    if (!node) waiting.current = waiting.current || document.activeElement === button.current;
    else if (waiting.current) {
      waiting.current = false;
      if (document.activeElement === document.body) node.focus({ preventScroll: true });
    }
    button.current = node;
  }, []);
  return { editing, opener, open: () => { waiting.current = true; setEditing(true); }, close: () => setEditing(false) };
}

export interface InPlaceFormProps {
  label: string;
  value: string;
  max: number;
  /** The exact action, on its button. */
  action: string;
  onSave: (text: string) => Promise<unknown>;
  failed: (error: unknown) => string;
  onClose: () => void;
}

/** Cmd+Enter saves, Escape gives the old text back. */
export function InPlaceForm({ label, value, max, action, onSave, failed, onClose }: InPlaceFormProps) {
  const [text, setText] = useState(value);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const save = async () => {
    if (busy) return;
    if (text.trim() === value.trim()) return onClose();
    setBusy(true);
    setError(undefined);
    try {
      await onSave(text.trim());
      onClose();
    } catch (reason) {
      setError(failed(reason));
      setBusy(false);
    }
  };
  return (
    <form noValidate onSubmit={(event) => { event.preventDefault(); void save(); }}>
      <Field label={label} aside={nearly(text.length, max)}>
        <Textarea
          autoFocus
          rows={3}
          maxLength={max}
          value={text}
          disabled={busy}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) { event.preventDefault(); void save(); }
            if (event.key === 'Escape') { event.stopPropagation(); onClose(); }
          }}
        />
      </Field>
      {error && <Notice tone="danger" className="mt-2">{error}</Notice>}
      <div className="mt-2 flex justify-end gap-2">
        <Button size="sm" variant="ghost" disabled={busy} onClick={onClose}>{common.cancel}</Button>
        <Button size="sm" type="submit" loading={busy}>{action}</Button>
      </div>
    </form>
  );
}

const words = hubPassSpace.description;
/** The server takes no longer one. */
export const DESCRIPTION_MAX = 1000;

/** The small button that opens a description nobody wrote yet. */
export const AddDescription = React.forwardRef<HTMLButtonElement, { title: string; onClick: () => void }>(function AddDescription({ title, onClick }, ref) {
  return <Button ref={ref} size="sm" variant="ghost" aria-label={`${words.add}: ${title}`} className="-ml-2.5" onClick={onClick}><Plus aria-hidden="true" />{words.add}</Button>;
});

/** The description of a video that is not in the pass yet: it leaves with the video. */
export function DescriptionField({ title, value, onChange }: { title: string; value: string | undefined; onChange: (text: string) => void }) {
  const [open, setOpen] = useState(Boolean(value));
  if (!open) return <AddDescription title={title} onClick={() => setOpen(true)} />;
  return (
    <Field hideLabel label={words.label(title)}>
      <Textarea autoFocus={!value} rows={2} maxLength={DESCRIPTION_MAX} value={value ?? ''} placeholder={words.label(title)} onChange={(event) => onChange(event.target.value)} />
    </Field>
  );
}
