import { useEffect, useRef, useState } from 'react';
import { changesOf, handleFrom, problemsOf, type ChannelEdits, type ChannelField, type ChannelValues, type FieldErrors } from './channelForm';
import { channelRefusal } from './channelRefusal';
import { useHandleStatus } from './useHandleStatus';

interface ChannelFormOptions {
  /** The channel as it is saved, or an empty one. */
  saved: ChannelValues;
  /** What was typed earlier and not saved. */
  kept?: ChannelEdits;
  /** A new channel: the handle follows the name until it is written by hand. */
  handleFollowsName?: boolean;
  /** Said when the server gives no reason we know. */
  failed: string;
}

/**
 * One channel being written. Only the changes are kept, over the saved channel: a field that
 * was not touched always shows what is saved.
 */
export function useChannelForm({ saved, kept = {}, handleFollowsName = false, failed }: ChannelFormOptions) {
  const [edits, setEdits] = useState(kept);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [problem, setProblem] = useState<string>();
  const [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const [refusals, setRefusals] = useState(0);

  const values: ChannelValues = { ...saved, ...(handleFollowsName && { handle: handleFrom(edits.name ?? '') }), ...edits };
  const handle = useHandleStatus(values.handle, saved.handle);
  const changes = changesOf(values, saved);

  // The first field to correct takes the focus, once its error is on screen.
  useEffect(() => {
    if (refusals) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [refusals]);

  // After saving, what was sent stays on screen until the saved channel arrives to replace it.
  // What was typed since then is a new change.
  const accepted = useRef<ChannelEdits | null>(null);
  useEffect(() => {
    const sent = accepted.current;
    if (!sent) return;
    accepted.current = null;
    setEdits((now) => Object.fromEntries(Object.entries(now).filter(([field, value]) => value !== sent[field as ChannelField])));
  }, [saved]);

  const set = (patch: ChannelEdits) => {
    setEdits((before) => ({ ...before, ...patch }));
    setProblem(undefined);
    setErrors((before) => Object.fromEntries(Object.entries(before).filter(([field]) => !(field in patch))));
  };
  const flag = (found: FieldErrors) => { setErrors((before) => ({ ...before, ...found })); };

  /** Runs `send` with what changed if nothing is left to correct. Answers true when it was accepted. */
  const submit = async (send: (changes: ChannelEdits) => Promise<unknown>): Promise<boolean> => {
    if (busy) return false;
    const found = problemsOf(values, handle);
    setErrors(found);
    setProblem(undefined);
    if (Object.keys(found).length) { setRefusals((count) => count + 1); return false; }
    setBusy(true);
    try {
      await send(changes);
      accepted.current = edits;
      return true;
    } catch (reason) {
      const { field, message } = channelRefusal(reason, failed);
      if (field) { setErrors({ [field]: message }); setRefusals((count) => count + 1); } else setProblem(message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  return {
    ref: form,
    values,
    handle,
    errors,
    problem,
    busy,
    edits,
    changed: Object.keys(changes).length > 0,
    set,
    flag,
    discard: () => { setEdits({}); setErrors({}); setProblem(undefined); },
    submit,
  };
}
export type ChannelForm = ReturnType<typeof useChannelForm>;
