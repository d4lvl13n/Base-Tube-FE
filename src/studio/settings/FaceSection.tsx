import React, { useEffect, useRef, useState } from 'react';
import { UserRound } from 'lucide-react';
import type { FaceReference } from '../../types/ctr';
import { face as text } from '../copy/settings';
import { Button, ButtonLink, Notice, Skeleton, toast } from '../ui';
import { ImageTile } from './ImageTile';
import { RemoveDialog } from './RemoveDialog';
import { settingsPath } from './sections';

const TYPES = ['image/png', 'image/jpeg'];
const MAX_BYTES = 5 * 1024 * 1024;

export interface FaceSectionProps {
  photo: FaceReference | null;
  loading: boolean;
  uploading: boolean;
  /** Why the last change was not saved. */
  error: string | null;
  onUpload: (file: File) => Promise<void>;
  onRemove: () => Promise<void>;
  onClearError: () => void;
}

/** One photo of the creator's face, as large as it deserves: a click or a drop replaces it. */
export function FaceSection({ photo, loading, uploading, error, onUpload, onRemove, onClearError }: FaceSectionProps) {
  const [chosen, setChosen] = useState<string | null>(null);
  const [refused, setRefused] = useState(false);
  const [removing, setRemoving] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  // The change was asked here and the photo is another one now: say it, once.
  const asked = useRef(false);
  useEffect(() => { if (error) asked.current = false; }, [error]);
  useEffect(() => {
    if (!asked.current) return;
    asked.current = false;
    toast.success(photo?.hasFaceReference ? text.saved : text.removed);
  }, [photo]);

  const upload = async (file: File) => {
    onClearError();
    const ok = TYPES.includes(file.type) && file.size <= MAX_BYTES;
    setRefused(!ok);
    if (!ok) return;
    const url = URL.createObjectURL(file);
    setChosen(url);
    asked.current = true;
    try { await onUpload(file); } finally { setChosen(null); URL.revokeObjectURL(url); }
  };

  if (loading) return <div role="status" aria-label={text.loading}><Skeleton className="mb-1.5 h-5 w-24" /><Skeleton className="size-64 rounded-xl" /></div>;
  const saved = Boolean(photo?.hasFaceReference);
  const problem = refused ? text.wrongFile : error;
  return (
    <div className="space-y-4">
      <ImageTile
        label={text.label}
        info={text.tips}
        action={text.add}
        icon={<UserRound aria-hidden="true" />}
        filled={saved}
        src={chosen ?? photo?.thumbnailUrl}
        alt={text.alt}
        busy={uploading}
        accept={TYPES.join(',')}
        inputRef={input}
        invalid={Boolean(problem)}
        onFile={(file) => { void upload(file); }}
        className="w-64"
        frameClassName="aspect-square"
      />
      {problem && <Notice tone="danger">{problem}</Notice>}
      {saved && (
        <div className="flex flex-wrap gap-2">
          <Button disabled={uploading} onClick={() => input.current?.click()}>{text.replace}</Button>
          <Button variant="ghost" disabled={uploading} onClick={() => setRemoving(true)}>{text.remove}</Button>
        </div>
      )}
      <p className="text-ui-sm text-st-fg-2">{text.privacy}</p>
      {saved && <ButtonLink size="sm" to={settingsPath('style', '?profile=new')}>{text.toStyle}</ButtonLink>}
      <RemoveDialog
        open={removing}
        onOpenChange={setRemoving}
        title={text.removeTitle}
        body={text.removeBody}
        action={text.remove}
        onConfirm={async () => { onClearError(); asked.current = true; await onRemove(); }}
      />
    </div>
  );
}
