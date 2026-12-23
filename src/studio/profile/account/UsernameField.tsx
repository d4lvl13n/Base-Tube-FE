import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import web3AuthApi from '../../../api/web3authapi';
import { common } from '../../copy/common';
import { profile } from '../../copy/profile';
import { Button, Field, Input, Skeleton } from '../../ui';

const text = profile.account;
const words = profile.ideas;
const MOST = 6;

interface UsernameFieldProps {
  value: string;
  error?: string;
  disabled: boolean;
  onChange: (username: string) => void;
}

/** The username, with ideas for whoever asks. */
export function UsernameField({ value, error, disabled, onChange }: UsernameFieldProps) {
  const [asked, setAsked] = useState(false);
  return (
    <div className="space-y-3">
      <Field
        label={text.username}
        info={text.usernameInfo}
        error={error}
        aside={!asked && <Button size="sm" variant="ghost" className="-my-1.5 -mr-2 h-7 px-2" disabled={disabled} onClick={() => setAsked(true)}>{words.suggest}</Button>}
      >
        <Input value={value} maxLength={30} autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} disabled={disabled} onChange={(event) => onChange(event.target.value)} />
      </Field>
      {asked && <Ideas disabled={disabled} onPick={onChange} />}
    </div>
  );
}

/** One click takes an idea; it is saved with the rest of the form. */
function Ideas({ disabled, onPick }: { disabled: boolean; onPick: (username: string) => void }) {
  const { data: ideas, isFetching, refetch } = useQuery({
    queryKey: ['usernameIdeas'],
    queryFn: async () => Array.from(new Set((await web3AuthApi.getUsernameSuggestions()).suggestions)).slice(0, MOST),
    staleTime: Infinity,
    retry: false,
  });
  if (isFetching) return <div aria-busy="true" className="flex flex-wrap gap-2">{['w-28', 'w-24', 'w-32', 'w-28'].map((width, at) => <Skeleton key={at} className={`h-8 rounded-lg coarse:h-10 ${width}`} />)}</div>;
  if (!ideas) {
    return (
      <p role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-ui-sm text-st-fg-2">
        {words.failed}
        <Button size="sm" disabled={disabled} onClick={() => void refetch()}>{common.retry}</Button>
      </p>
    );
  }
  if (!ideas.length) return <p role="status" className="text-ui-sm text-st-fg-2">{words.none}</p>;
  return (
    <div role="group" aria-label={words.label} className="flex flex-wrap gap-2">
      {ideas.map((idea) => <Button key={idea} size="sm" disabled={disabled} onClick={() => onPick(idea)}>{idea}</Button>)}
    </div>
  );
}
