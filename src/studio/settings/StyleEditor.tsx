import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { StudioProfile, StudioProfileSettings } from '../../types/thumbnailStudio';
import { common } from '../copy/common';
import { channelStyles as text } from '../copy/settings';
import { Button, Checkbox, cn, Field, Input, Notice, toast } from '../ui';
import { StyleLimitNotice } from './planLimit';
import { RemoveDialog } from './RemoveDialog';
import { StyleImagesFields } from './StyleImagesFields';
import { StyleOptions } from './StyleOptions';
import { useSaveStyle } from './useSaveStyle';
import { useStyleForm } from './useStyleForm';
import { useStyleImages } from './useStyleImages';

export interface StyleEditorProps {
  /** The one to change; none to make a new one. */
  style: StudioProfile | null;
  accepted?: Partial<StudioProfileSettings> | null;
  describeAction?: (assetId: string) => React.ReactNode;
  /** One column, beside a project. */
  narrow: boolean;
  refresh: () => Promise<StudioProfile[]>;
  /** Saved, removed or left. */
  onClose: (saved?: StudioProfile) => void;
}

/** One channel style: a name and its images first, everything else closed under them. */
export function StyleEditor({ style, accepted, describeAction, narrow, refresh, onClose }: StyleEditorProps) {
  const form = useStyleForm(style, accepted);
  const images = useStyleImages(form);
  const saving = useSaveStyle(form, refresh);
  const [removing, setRemoving] = useState(false);
  const { base, draft, patch, patchSettings } = form;
  const off = Boolean(saving.busy);
  const name = useRef<HTMLInputElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const isNew = useRef(!style);
  useEffect(() => {
    // A new one starts with its name. On a phone that would raise the keyboard over the page.
    const touch = window.matchMedia?.('(pointer: coarse)')?.matches;
    (isNew.current && !touch ? name.current : back.current)?.focus();
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (off || images.busy) return;
    const saved = await saving.save();
    if (saved) { toast.success(text.saved(saved.name || draft.name)); onClose(saved); }
  };
  const remove = async () => {
    if (await saving.remove()) { toast.success(text.removed(base!.name)); onClose(); }
  };
  const look = draft.settings.styleAssetId;
  const offered = accepted?.styleAssetId;
  const offerLook = Boolean(offered) && offered !== look;
  const suggest = look && describeAction?.(look);
  const suggestions = !base && Boolean(accepted);
  const { problem } = saving;

  return (
    <form aria-label={base ? base.name : text.create} onSubmit={(event) => { void submit(event); }} className={cn('space-y-5', !narrow && '[&>:not(footer)_:is(input,textarea,button)]:scroll-mb-32')}>
      <Button ref={back} size="sm" variant="ghost" className="-ml-2.5" disabled={off} onClick={() => onClose()}><ArrowLeft aria-hidden="true" />{text.back}</Button>
      {suggestions && <Notice>{text.checkSuggestions}</Notice>}
      <Field label={text.name} className={cn(!narrow && 'sm:max-w-sm')}>
        <Input ref={name} required maxLength={80} value={draft.name} placeholder={text.namePlaceholder} disabled={off} autoComplete="off" onChange={(event) => patch({ name: event.target.value })} />
      </Field>
      <StyleImagesFields
        images={images}
        disabled={off}
        narrow={narrow}
        underLook={(offerLook || suggest) && (
          <>
            {offerLook && <Notice action={<Button size="sm" disabled={off} onClick={() => patchSettings({ styleAssetId: offered })}>{text.useLook}</Button>}>{text.otherLook}</Notice>}
            {suggest}
          </>
        )}
      />
      <StyleOptions form={form} disabled={off} narrow={narrow} open={suggestions} />
      <Checkbox label={text.byDefault} checked={draft.isDefault} disabled={off} onChange={(isDefault) => patch({ isDefault })} />

      {/* What went wrong stays with the buttons, in view while the form scrolls. */}
      <footer className={cn('space-y-3', !narrow && 'sticky bottom-0 z-10 -mb-4 bg-st-surface py-4 max-md:bottom-[calc(var(--st-tabbar)+env(safe-area-inset-bottom))]')}>
        {problem?.kind === 'error' && <Notice tone="danger">{problem.message}</Notice>}
        {problem?.kind === 'refused' && <StyleLimitNotice problem={problem.refusal} />}
        {problem?.kind === 'conflict' && base && (
          <Notice
            tone="warning"
            role="alert"
            title={text.conflict}
            action={
              <>
                <Button size="sm" onClick={() => { saving.clear(); form.becomeNew(); }}>{text.keepMine}</Button>
                {problem.latest && <Button size="sm" variant="ghost" onClick={() => { saving.clear(); form.startFrom(problem.latest!); }}>{text.loadLatest}</Button>}
              </>
            }
          >
            <p>{text.conflictBody}</p>
          </Notice>
        )}
        <div className="flex flex-wrap items-center justify-end gap-2">
          {base && (
            <Button variant="ghost" aria-label={text.remove} className="-ml-3.5 mr-auto" disabled={off} onClick={() => setRemoving(true)}>
              {common.remove}
            </Button>
          )}
          <Button disabled={off} onClick={() => onClose()}>{common.cancel}</Button>
          <Button type="submit" variant="solid" disabled={images.busy} loading={saving.busy === 'save'}>{text.save}</Button>
        </div>
      </footer>
      {base && (
        <RemoveDialog open={removing} onOpenChange={setRemoving} title={text.removeTitle(base.name)} body={text.removeBody} action={text.remove} onConfirm={remove} />
      )}
    </form>
  );
}
