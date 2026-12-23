import React, { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { updateProfile } from '../../../api/profile';
import { useAuth } from '../../../contexts/AuthContext';
import { PROFILE_KEY } from '../../../hooks/useProfileData';
import type { UserProfile } from '../../../types/user';
import { profile as copy } from '../../copy/profile';
import { Button, Field, Input, Notice, toast } from '../../ui';
import { asFormData, changesOf, pictureProblem, problemsOf, refusalOf, valuesOf, type AccountEdits, type AccountErrors } from './accountForm';
import { PictureField } from './PictureField';
import { UsernameField } from './UsernameField';

const text = copy.account;

/**
 * The picture and the username, for everyone. The name and the email of an account opened with an
 * email are kept by its sign-in: they change on the page of the sign-in, not here.
 */
export function ProfileForm({ profile, byEmail }: { profile: UserProfile; byEmail: boolean }) {
  const client = useQueryClient();
  const { user, setUser } = useAuth();
  const [edits, setEdits] = useState<AccountEdits>({});
  const [errors, setErrors] = useState<AccountErrors>({});
  const [problem, setProblem] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [refusals, setRefusals] = useState(0);
  const form = useRef<HTMLFormElement>(null);

  const saved = valuesOf(profile);
  const values = { ...saved, ...edits };
  const changes = changesOf(edits, saved);
  const changed = Object.keys(changes).length > 0;

  // The first field to correct takes the focus, once its error is on screen.
  useEffect(() => {
    if (refusals) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [refusals]);

  const set = (patch: AccountEdits) => {
    setEdits((before) => ({ ...before, ...patch }));
    setProblem(undefined);
    setErrors((before) => Object.fromEntries(Object.entries(before).filter(([field]) => !(field in patch))));
  };
  const refuse = (found: AccountErrors) => { setErrors(found); setRefusals((count) => count + 1); };
  const pick = (picture: File | undefined) => {
    const wrong = picture && pictureProblem(picture);
    if (wrong) return setErrors((before) => ({ ...before, picture: wrong }));
    set({ picture });
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!changed || busy) return;
    const found = problemsOf(changes);
    if (Object.keys(found).length) return refuse(found);
    setBusy(true);
    setProblem(undefined);
    try {
      const { username, name, email, profile_image_url } = await updateProfile(asFormData(changes));
      const next = { username, name, email, profile_image_url };
      client.setQueryData<UserProfile>(PROFILE_KEY, (before) => before && { ...before, ...next });
      if (user) setUser({ ...user, ...next, profile_image_url: profile_image_url ?? '' });
      setEdits({});
      toast.success(text.saved);
    } catch (reason) {
      const refusal = refusalOf(reason, changes);
      if (refusal.errors) refuse(refusal.errors); else setProblem(refusal.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form ref={form} noValidate aria-label={text.form} onSubmit={(event) => { void submit(event); }} className="space-y-5">
      <PictureField saved={profile.profile_image_url} chosen={edits.picture} name={saved.username} error={errors.picture} disabled={busy} onChange={pick} />
      <UsernameField value={values.username} error={errors.username} disabled={busy} onChange={(username) => set({ username })} />
      {!byEmail && (
        <>
          <Field label={text.name} info={text.nameInfo} error={errors.name}>
            <Input value={values.name} maxLength={100} autoComplete="name" disabled={busy} onChange={(event) => set({ name: event.target.value })} />
          </Field>
          <Field label={text.email} error={errors.email}>
            <Input type="email" value={values.email} maxLength={255} autoComplete="email" disabled={busy} onChange={(event) => set({ email: event.target.value })} />
          </Field>
        </>
      )}
      {problem && <Notice tone="danger">{problem}</Notice>}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {changed && !busy && <Button variant="ghost" onClick={() => { setEdits({}); setErrors({}); setProblem(undefined); }}>{text.discard}</Button>}
        <Button type="submit" variant="solid" disabled={!changed} loading={busy}>{text.save}</Button>
      </div>
    </form>
  );
}
