import React, { useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { onboardingApi } from '../../../api/onboarding';
import { useAuth } from '../../../contexts/AuthContext';
import type { User } from '../../../types/auth';
import { join } from '../../copy/join';
import { profile } from '../../copy/profile';
import { problemsOf } from '../../profile/account/accountForm';
import { UsernameField } from '../../profile/account/UsernameField';
import { Button } from '../../ui';
import { HOME } from '../nav';
import { JoinFrame } from './JoinFrame';
import { forgetReturn, savedReturn } from './returnTo';

const words = join.username;
const TAKEN = 409;

/** A new wallet account has a name made from its address: here it gets one people can read. */
export default function UsernamePage() {
  const { user } = useAuth();
  // Only a wallet account comes here: one opened with an email has its username already.
  return user ? <UsernameStep user={user} /> : <Navigate to={HOME} replace />;
}

function UsernameStep({ user }: { user: User }) {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [to] = useState(savedReturn);
  const [username, setUsername] = useState(user.username ?? '');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  const refuse = (problem: string) => { setError(problem); form.current?.querySelector('input')?.focus(); };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const chosen = username.trim();
    const problem = problemsOf({ username: chosen }).username;
    if (problem) return refuse(problem);
    setBusy(true);
    setError(undefined);
    try {
      if (chosen !== user.username) await onboardingApi.updateUsername(chosen);
      const done = await onboardingApi.completeOnboarding();
      setUser(done.user);
      forgetReturn();
      navigate(to ?? HOME, { replace: true });
    } catch (reason) {
      setBusy(false);
      refuse((reason as { response?: { status?: number } }).response?.status === TAKEN ? profile.account.usernameTaken : words.failed);
    }
  };

  return (
    <JoinFrame to={to} title={words.title}>
      <form ref={form} noValidate aria-label={words.form} onSubmit={(event) => { void submit(event); }} className="space-y-5">
        <UsernameField value={username} error={error} disabled={busy} onChange={(next) => { setUsername(next); setError(undefined); }} />
        <Button type="submit" variant="solid" block loading={busy}>{words.save}</Button>
      </form>
    </JoinFrame>
  );
}
