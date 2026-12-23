import React, { useState } from 'react';
import { thumbnailPackagingApi } from '../../api/thumbnailPackaging';
import { LOOKS_CHANGED } from '../brief/LookPicker';
import { library } from '../copy/library';
import { Button, Field, Input, Notice, toast } from '../ui';

const text = library.look;

/** Keeps the look of an image, to copy on the next thumbnails. Saving the same image again renames it. */
export function SaveLook({ imageUrl, onDone }: { imageUrl: string; onDone: () => void }) {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || !name.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const saved = await thumbnailPackagingApi.save(imageUrl, name.trim());
      window.dispatchEvent(new Event(LOOKS_CHANGED));
      toast.success(text.saved(saved.name));
      onDone();
    } catch (failure) {
      const message = (failure as { response?: { data?: { error?: { message?: unknown } } } })?.response?.data?.error?.message;
      setError(typeof message === 'string' && message ? message : text.failed);
      setBusy(false);
    }
  };
  return (
    <form className="space-y-4" onSubmit={(event) => void save(event)}>
      <Field label={text.name} info={text.info}>
        <Input autoFocus maxLength={80} placeholder={text.placeholder} disabled={busy} value={name} onChange={(event) => setName(event.target.value)} />
      </Field>
      {error && <Notice tone="danger">{error}</Notice>}
      <Button type="submit" block variant="solid" loading={busy} disabled={!name.trim()}>{text.save}</Button>
    </form>
  );
}
