import React, { useEffect, useId, useRef, useState } from 'react';
import type { ApiKeyScope, IssuedApiKey } from '../../../api/apiKeys';
import { useChannelSelection } from '../../../contexts/ChannelSelectionContext';
import { useCreateApiKey } from '../../../hooks/useApiKeys';
import { plainApiError } from '../../../utils/plainApiError';
import { common } from '../../copy/common';
import { hubApi as words } from '../../copy/hubApi';
import { Button, Checkbox, CopyField, Dialog, Field, Input, Notice, Select } from '../../ui';

const SCOPES = Object.keys(words.scopes) as ApiKeyScope[];
const EVERY_CHANNEL = 'all';
/** Longer than a dialog takes to close. */
const CLOSING_MS = 300;

export interface CreateKeyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultScopes: readonly ApiKeyScope[];
}

/** Names a key and says what it may do, then shows it once. */
export function CreateKeyDialog({ open, onOpenChange, defaultScopes }: CreateKeyDialogProps) {
  const { channels } = useChannelSelection();
  const create = useCreateApiKey();
  const form = useId();
  const first = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [channelId, setChannelId] = useState(EVERY_CHANNEL);
  const [scopes, setScopes] = useState<readonly ApiKeyScope[]>(defaultScopes);
  // The key itself is shown from here, until the dialog closes: never in the address, never in a list.
  const [issued, setIssued] = useState<IssuedApiKey | null>(null);

  const { reset } = create;
  const defaults = useRef(defaultScopes);
  defaults.current = defaultScopes;
  useEffect(() => {
    if (!open) {
      // The key is let go as soon as the dialog has left the screen.
      const timer = window.setTimeout(() => setIssued(null), CLOSING_MS);
      return () => window.clearTimeout(timer);
    }
    setName('');
    setChannelId(EVERY_CHANNEL);
    setScopes(defaults.current);
    setIssued(null);
    reset();
  }, [open, reset]);

  const ready = Boolean(name.trim()) && scopes.length > 0;
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!ready || create.isPending) return;
    create.mutate(
      { name: name.trim(), scopes: SCOPES.filter((scope) => scopes.includes(scope)), channelId: channelId === EVERY_CHANNEL ? null : Number(channelId) },
      // The answer holds the key: the request lets go of it.
      { onSuccess: (answer) => { setIssued(answer); reset(); } },
    );
  };

  if (issued) {
    return (
      <Dialog
        open={open}
        // One way out: a click beside the dialog would lose the key.
        locked
        onOpenChange={onOpenChange}
        title={words.issued.title}
        description={words.issued.once}
        footer={<Button variant="solid" onClick={() => onOpenChange(false)}>{words.issued.done}</Button>}
      >
        <IssuedKey value={issued.key} />
      </Dialog>
    );
  }
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      locked={create.isPending}
      initialFocus={first}
      title={words.create}
      footer={(
        <>
          <Button disabled={create.isPending} onClick={() => onOpenChange(false)}>{common.cancel}</Button>
          <Button type="submit" form={form} variant="primary" loading={create.isPending} disabled={!ready}>{words.create}</Button>
        </>
      )}
    >
      <form id={form} onSubmit={submit} className="space-y-5">
        <Field label={words.name}>
          <Input ref={first} value={name} maxLength={100} autoComplete="off" placeholder={words.form.placeholder} onChange={(event) => setName(event.target.value)} />
        </Field>
        {channels.length > 0 && (
          <Field label={words.channel}>
            <Select value={channelId} onChange={(event) => setChannelId(event.target.value)}>
              <option value={EVERY_CHANNEL}>{words.form.allChannels}</option>
              {channels.map((channel) => <option key={channel.id} value={String(channel.id)}>{channel.name}</option>)}
            </Select>
          </Field>
        )}
        <fieldset>
          <legend className="mb-3 text-ui-sm font-medium text-st-fg">{words.permissions}</legend>
          <div className="space-y-3">
            {SCOPES.map((scope) => (
              <Checkbox
                key={scope}
                label={words.scopes[scope].label}
                info={words.scopes[scope].info}
                checked={scopes.includes(scope)}
                onChange={(on) => setScopes((now) => (on ? [...now, scope] : now.filter((other) => other !== scope)))}
              />
            ))}
          </div>
        </fieldset>
        {create.isError && <Notice tone="danger">{plainApiError(create.error, words.form.failed).message}</Notice>}
      </form>
    </Dialog>
  );
}

/** The form is gone, and the focus with it: it goes to the key, ready to copy. */
function IssuedKey({ value }: { value: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => box.current?.querySelector('input')?.focus(), []);
  return <div ref={box}><CopyField mono label={words.issued.label} value={value} /></div>;
}
