import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { hubChannels } from '../../copy/hubChannels';
import { Button, Field, Input, Notice, Spinner } from '../../ui';
import { asHandle } from './channelForm';
import { HandleIdeas } from './HandleIdeas';
import type { ChannelForm } from './useChannelForm';
import type { HandleStatus } from './useHandleStatus';

const text = hubChannels.fields;

/** The handle and its fixed ending; what the check says stands at the end of the line, in its own place. */
function HandleInput({ status, ...input }: { status: HandleStatus } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative">
      <Input autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="off" className="pr-24" {...input} />
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-3 flex items-center gap-2 text-ui text-st-fg-3">
        {text.handleSuffix}
        <span className="grid size-4 place-items-center">
          {status === 'checking' && <Spinner className="size-3.5" />}
          {status === 'free' && <Check className="size-4 text-st-success-fg" />}
        </span>
      </span>
    </div>
  );
}

interface HandleFieldProps {
  form: ChannelForm;
  /** The handle in use now: changing it breaks the links that carry it. */
  current?: string;
  /** Shows a button to ask for ideas. Without it they come only when the handle is taken. */
  offerIdeas?: boolean;
}

export function HandleField({ form, current, offerIdeas = false }: HandleFieldProps) {
  const { values, handle: status, errors, busy } = form;
  const name = values.name.trim();
  // The name the ideas were asked for: a changed name is not sent letter by letter.
  const [askedFor, setAskedFor] = useState<string>();
  const nameReady = name.length >= 3;
  const ideas = nameReady && (status === 'taken' || askedFor === name);
  return (
    <div className="space-y-3">
      <Field
        label={text.handle}
        info={text.handleInfo}
        error={errors.handle ?? (status === 'taken' ? text.handleTaken : undefined)}
        aside={offerIdeas && nameReady && !ideas && (
          <Button size="sm" variant="ghost" className="-my-1.5 -mr-2 h-7 px-2" disabled={busy} onClick={() => setAskedFor(name)}>{hubChannels.ideas.suggest}</Button>
        )}
      >
        <HandleInput status={status} disabled={busy} value={values.handle} onChange={(event) => form.set({ handle: asHandle(event.target.value) })} />
      </Field>
      <span role="status" className="sr-only">{status === 'free' ? text.handleFree : status === 'checking' ? text.handleChecking : ''}</span>
      {status === 'unchecked' && <Notice>{text.handleUnchecked}</Notice>}
      {ideas && <HandleIdeas name={name} description={values.description} disabled={busy} onPick={(handle) => form.set({ handle: asHandle(handle) })} />}
      {current && status !== 'kept' && status !== 'short' && <Notice tone="warning">{text.handleMoves(current)}</Notice>}
    </div>
  );
}
