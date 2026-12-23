import React, { useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { channel as copy } from '../copy/channel';
import { Button, Field, Textarea, YouTubeLogo } from '../ui';

const EXAMPLES = ['@finalboss6969', '@AmazingAerialTV'];

export interface AuditFormProps {
  draft: { channel: string; goal: string };
  onDraft: (change: (current: { channel: string; goal: string }) => { channel: string; goal: string }) => void;
  onSubmit: (channel: string) => void;
  /** Channels to try, for someone who never audited one. */
  examples?: boolean;
}

/** One link, one button. The goal stays out of the way until it is wanted. */
export function AuditForm({ draft, onDraft, onSubmit, examples = false }: AuditFormProps) {
  const [goalOpen, setGoalOpen] = useState(Boolean(draft.goal));
  const goal = useRef<HTMLTextAreaElement>(null);
  const showGoal = goalOpen || Boolean(draft.goal);
  const setChannel = (channel: string) => onDraft((current) => ({ ...current, channel }));

  return (
    <form
      aria-label={copy.form.label}
      onSubmit={(event) => { event.preventDefault(); onSubmit(draft.channel); }}
      className="rounded-2xl bg-st-raised p-3 shadow-st-composer transition-shadow duration-200 focus-within:shadow-st-composer-focus"
    >
      <label className="flex cursor-text items-center gap-3 px-2">
        <YouTubeLogo className="h-5 w-auto shrink-0" label="" />
        <input
          type="text"
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-label={copy.form.channel}
          placeholder={copy.form.placeholder}
          value={draft.channel}
          onChange={(event) => setChannel(event.target.value)}
          className="h-12 w-full min-w-0 bg-transparent text-title text-st-fg outline-none placeholder:text-st-fg-3"
        />
      </label>
      <div className="pt-3">
        {showGoal && (
          <Field label={copy.form.goal} info={copy.form.goalInfo} className="mb-4 px-2">
            <Textarea
              ref={goal}
              rows={1}
              maxLength={280}
              value={draft.goal}
              placeholder={copy.form.goalPlaceholder}
              onChange={(event) => onDraft((current) => ({ ...current, goal: event.target.value }))}
            />
          </Field>
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          {!showGoal && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => { setGoalOpen(true); requestAnimationFrame(() => goal.current?.focus()); }}
            >
              <Plus aria-hidden="true" />{copy.form.addGoal}
            </Button>
          )}
          {examples && (
            <span className="hidden items-center gap-x-1 text-ui-sm text-st-fg-3 sm:flex">
              {copy.form.examples}
              {EXAMPLES.map((example) => (
                <Button key={example} variant="ghost" size="sm" onClick={() => setChannel(example)}>{example}</Button>
              ))}
            </span>
          )}
          <span className="ml-auto pr-2 text-ui-sm text-st-fg-2 sm:pr-0">{copy.form.free}</span>
          <Button type="submit" variant="primary" size="lg" className="basis-full sm:basis-auto" disabled={!draft.channel.trim()}>{copy.form.submit}</Button>
        </div>
      </div>
    </form>
  );
}
