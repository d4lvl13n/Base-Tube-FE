import React, { useState } from 'react';
import { useApplyReferralCode } from '../../../hooks/useProfileData';
import { profile } from '../../copy/profile';
import { Button, Field, Input, toast } from '../../ui';
import { codeRefusal } from './codeRefusal';

const text = profile.invite;

/** A whole invite link is as good as the code at its end. */
export const codeOf = (typed: string): string => {
  const said = typed.trim();
  return /[?&]ref=([^&#\s]+)/.exec(said)?.[1] ?? said;
};

/** For a person who signed up without their friend's link. */
export function FriendCode() {
  const apply = useApplyReferralCode();
  const [typed, setTyped] = useState('');
  const [error, setError] = useState<string>();
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (apply.isPending) return;
    const code = codeOf(typed);
    if (!code) return setError(text.codeNeeded);
    setError(undefined);
    try {
      await apply.mutateAsync(code);
      setTyped('');
      toast.success(text.applied);
    } catch (reason) {
      setError(codeRefusal(reason));
    }
  };
  return (
    <form noValidate aria-label={text.code} onSubmit={(event) => { void submit(event); }} className="flex items-start gap-2">
      <Field label={text.code} info={text.codeInfo} error={error} className="min-w-0 flex-1">
        <Input value={typed} autoComplete="off" autoCapitalize="none" spellCheck={false} disabled={apply.isPending} onChange={(event) => { setTyped(event.target.value); setError(undefined); }} />
      </Field>
      {/* On the field's own line, under its label. */}
      <Button type="submit" loading={apply.isPending} className="mt-[1.625rem]">{text.apply}</Button>
    </form>
  );
}
